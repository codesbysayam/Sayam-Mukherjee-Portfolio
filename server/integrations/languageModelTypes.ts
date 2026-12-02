/**
 * Provider-neutral interfaces for server-side language model / portfolio assistant integration.
 * Keeps route handlers and domain logic decoupled from any specific vendor SDK.
 */

export type LanguageModelRole = "user" | "assistant" | "system";

export interface LanguageModelMessage {
  role: LanguageModelRole;
  content: string;
}

export interface LanguageModelRequest {
  message: string;
  history?: LanguageModelMessage[];
  stream?: boolean;
}

export interface LanguageModelResponse {
  text: string;
  providerId: string;
}

export interface LanguageModelProvider {
  readonly id: string;
  generateReply(request: LanguageModelRequest): Promise<LanguageModelResponse>;
}
