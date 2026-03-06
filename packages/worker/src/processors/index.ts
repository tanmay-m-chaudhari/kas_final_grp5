export interface TaskPayload {
  [key: string]: unknown;
}

export interface ProcessResult {
  success: boolean;
  output?: unknown;
  error?: string;
}

export async function processTask(
  queueName: string,
  payload: TaskPayload
): Promise<ProcessResult> {
  switch (queueName) {
    case "email": {
      const { to, subject } = payload as { to?: string; subject?: string };
      if (!to || !subject) {
        return { success: false, error: "Missing required fields: to, subject" };
      }
      await new Promise((r) => setTimeout(r, 50));
      return { success: true, output: { messageId: `msg_${Date.now()}`, to, subject } };
    }
    case "image-resize": {
      const { url, width, height } = payload as {
        url?: string;
        width?: number;
        height?: number;
      };
      if (!url) {
        return { success: false, error: "Missing required field: url" };
      }
      await new Promise((r) => setTimeout(r, 100));
      return { success: true, output: { resized: true, url, width: width ?? 800, height: height ?? 600 } };
    }
    case "data-export": {
      const { userId, format } = payload as { userId?: string; format?: string };
      if (!userId) {
        return { success: false, error: "Missing required field: userId" };
      }
      await new Promise((r) => setTimeout(r, 200));
      return {
        success: true,
        output: {
          exportId: `exp_${Date.now()}`,
          userId,
          format: format ?? "csv",
          rows: Math.floor(Math.random() * 10000),
        },
      };
    }
    default:
      await new Promise((r) => setTimeout(r, 25));
      return { success: true, output: { queueName, processed: true } };
  }
}
