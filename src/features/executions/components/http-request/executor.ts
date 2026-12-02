import Handlebars from "handlebars";
import { NonRetriableError } from "inngest";
import ky, { type Options as KyOptions } from "ky";
import type { NodeExecutor } from "@/features/executions/types";
import { httpRequestChannel } from "@/inngest/channels/http-request";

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
  nodeId,
  userId,
  context,
  step,
  publish,
}) => {
  await publish(httpRequestChannel({ userId }).status, {
    nodeId,
    status: "loading",
  });
  try {
    const result = await step.run("http-request", async () => {
      if (!data.endpoint) {
        await publish(httpRequestChannel({ userId }).status, {
          nodeId,
          status: "error",
        });
        throw new NonRetriableError(
          "HTTP Request Node: No endpoint configured",
        );
      }

      if (!data.variableName) {
        await publish(httpRequestChannel({ userId }).status, {
          nodeId,
          status: "error",
        });
        throw new NonRetriableError(
          "HTTP Request Node: Variable name not configured",
        );
      }

      if (!data.method) {
        await publish(httpRequestChannel({ userId }).status, {
          nodeId,
          status: "error",
        });
        throw new NonRetriableError("HTTP Request Node: Method not configured");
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

      return {
        ...context,
        [data.variableName]: responsePayload,
      };
    });

    await publish(httpRequestChannel({ userId }).status, {
      nodeId,
      status: "success",
    });

    return result;
  } catch (error) {
    await publish(httpRequestChannel({ userId }).status, {
      nodeId,
      status: "error",
    });
    throw error;
  }
};
