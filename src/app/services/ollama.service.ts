import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';

interface OllamaRequest {
  model: string;
  prompt: string;
  stream: boolean;
}

interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class OllamaService {
  private readonly apiUrl = 'http://localhost:11434/api/generate';
  private readonly defaultModel = 'gemma3:4b';

  constructor() {}

  sendMessage(prompt: string, model: string = this.defaultModel): Observable<string> {
    return new Observable<string>(observer => {
      const request: OllamaRequest = {
        model,
        prompt,
        stream: true
      };

      fetch(this.apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(request)
      })
        .then(response => {
          if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
          }

          if (!response.body) {
            throw new Error('Response body is null');
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = '';

          const processStream = (): void => {
            reader.read()
              .then(({ done, value }) => {
                if (done) {
                  observer.complete();
                  return;
                }

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                
                // Keep the last incomplete line in the buffer
                buffer = lines.pop() || '';

                for (const line of lines) {
                  if (line.trim()) {
                    try {
                      const data: OllamaResponse = JSON.parse(line);
                      
                      if (data.response) {
                        observer.next(data.response);
                      }

                      if (data.done) {
                        observer.complete();
                        return;
                      }
                    } catch (error) {
                      console.warn('Failed to parse JSON line:', line, error);
                      // Continue processing other lines
                    }
                  }
                }

                processStream();
              })
              .catch(error => {
                observer.error(new Error(`Stream reading error: ${error.message}`));
              });
          };

          processStream();
        })
        .catch(error => {
          observer.error(new Error(`Network error: ${error.message}`));
        });

      // Cleanup function
      return () => {
        // Note: fetch doesn't provide a direct way to cancel, but the reader can be cancelled
      };
    });
  }
}
