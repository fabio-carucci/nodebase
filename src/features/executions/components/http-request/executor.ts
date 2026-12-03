import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import ky, { isResponseSizeError, type Options as KyOptions } from "ky";
import {
  HTTP_TIMEOUT_MS,
  isBlockedAddressError,
  isTimeoutError,
  safeFetch,
} from "@/features/executions/lib/safe-fetch";
import type { NodeExecutor } from "@/features/executions/types";

const MAX_RESPONSE_BYTES = 5 * 1024 * 1024;

Handlebars.registerHelper("json", (context) => {
  const jsonString = JSON.stringify(context, null, 2);
  const safeString = new Handlebars.SafeString(jsonString);

  return safeString;
});

type HttpRequestData = {
  variableName?: string;
  endpoint?: string;
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: string;
};

export const httpRequestExecutor: NodeExecutor<HttpRequestData> = async ({
  data,
  context,
  step,
  report,
}) => {
  try {
    return await step.run("http-request", async () => {
      await report.loading(context);

      if (!data.endpoint) {
        throw await report.fail("HTTP Request Node: No endpoint configured");
      }

      if (!data.variableName) {
        throw await report.fail(
          "HTTP Request Node: Variable name not configured",
        );
      }

      if (!data.method) {
        throw await report.fail("HTTP Request Node: Method not configured");
      }

      // http://.../{{todo.httpResponse.data.userId}}
      let endpoint: string;
      try {
        const template = Handlebars.compile(data.endpoint);
        endpoint = template(context);
        if (!endpoint || typeof endpoint !== "string") {
          throw new NonRetriableError(
            "HTTP Request Node: Endpoint template must resolve to a non-empty string",
          );
        }
      } catch (error) {
        throw new NonRetriableError(
          `HTTP Request Node: Failed to resolve endpoint template: ${error}`,
        );
      }
      const protocol = URL.canParse(endpoint) ? new URL(endpoint).protocol : "";
      if (protocol !== "http:" && protocol !== "https:") {
        throw await report.fail(
          "HTTP Request Node: only http and https URLs are allowed",
        );
      }

      const method = data.method;

      const options: KyOptions = {
        method,
        fetch: safeFetch,
        // safeFetch times out the whole request, body included.
        timeout: false,
        maxResponseSize: MAX_RESPONSE_BYTES,
        // Inngest already retries the step.
        retry: 0,
      };

      if (["POST", "PUT", "PATCH"].includes(method)) {
        const resolved = Handlebars.compile(data.body || "{}")(context);
        JSON.parse(resolved);
        options.body = resolved;
        options.headers = {
          "Content-Type": "application/json",
        };
      }

      let response: Response;
      let responseData: unknown;
      try {
        response = await ky(endpoint, options);
        const contentType = response.headers.get("content-type");
        responseData = contentType?.includes("application/json")
          ? await response.json()
          : await response.text();
      } catch (error) {
        if (isBlockedAddressError(error)) {
          throw await report.fail(
            "HTTP Request Node: requests to private or local addresses are not allowed",
          );
        }
        if (isTimeoutError(error)) {
          throw await report.fail(
            `HTTP Request Node: the request timed out after ${HTTP_TIMEOUT_MS / 1000} seconds`,
          );
        }
        if (isResponseSizeError(error)) {
          throw await report.fail(
            `HTTP Request Node: the response is larger than ${MAX_RESPONSE_BYTES / 1024 / 1024} MB`,
          );
        }
        throw error;
      }

      const responsePayload = {
        httpResponse: {
          status: response.status,
          statusText: response.statusText,
          headers: response.headers,
          data: responseData,
        },
      };

      await report.success({ [data.variableName]: responsePayload });

      return {
        ...context,
        [data.variableName]: responsePayload,
      };
    });
  } catch (error) {
    await report.error(error);
    throw error;
  }
};
