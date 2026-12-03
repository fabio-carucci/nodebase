import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import ky, { type Options as KyOptions } from "ky";
import type { NodeExecutor } from "@/features/executions/types";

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
      const method = data.method;

      const options: KyOptions = {
        method,
      };

      if (["POST", "PUT", "PATCH"].includes(method)) {
        const resolved = Handlebars.compile(data.body || "{}")(context);
        JSON.parse(resolved);
        options.body = resolved;
        options.headers = {
          "Content-Type": "application/json",
        };
      }

      const response = await ky(endpoint, options);
      const contentType = response.headers.get("content-type");
      const responseData = contentType?.includes("application/json")
        ? await response.json()
        : await response.text();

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
