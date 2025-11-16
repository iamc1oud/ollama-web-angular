import { Component, ViewChild, ElementRef, AfterViewChecked, signal, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Message } from '../../models/message.model';
import { OllamaService } from '../../services/ollama.service';
import { MessageComponent } from '../message/message.component';
import { InputBoxComponent } from '../input-box/input-box.component';

@Component({
  selector: 'app-chat-container',
  standalone: true,
  imports: [CommonModule, MessageComponent, InputBoxComponent],
  templateUrl: './chat-container.component.html',
  styleUrls: ['./chat-container.component.css']
})
export class ChatContainerComponent implements AfterViewChecked {
  @ViewChild('messageContainer') messageContainer?: ElementRef;

  messages = signal<Message[]>([]);
  isLoading = signal<boolean>(false);
  private shouldScroll: boolean = false;

  constructor(private ollamaService: OllamaService) {
    // Effect to trigger scroll when messages change
    effect(() => {
      // Read the signal to track it
      this.messages();
      if (this.shouldScroll) {
        // Use setTimeout to ensure DOM has updated
        setTimeout(() => this.scrollToBottom(), 0);
      }
    });
  }

  ngAfterViewChecked(): void {
    if (this.shouldScroll) {
      this.scrollToBottom();
      this.shouldScroll = false;
    }
  }

  onSendMessage(content: string): void {
    // Add user message immediately
    const userMessage: Message = {
      id: this.generateId(),
      role: 'user',
      content,
      timestamp: new Date()
    };
    this.messages.update(msgs => [...msgs, userMessage]);
    this.shouldScroll = true;

    // Set loading state
    this.isLoading.set(true);

    // Create assistant message placeholder
    const assistantMessageId = this.generateId();
    const assistantMessage: Message = {
      id: assistantMessageId,
      role: 'assistant',
      content: '',
      timestamp: new Date()
    };
    this.messages.update(msgs => [...msgs, assistantMessage]);
    this.shouldScroll = true;

    // Call OllamaService and subscribe to streaming response
    this.ollamaService.sendMessage(content).subscribe({
      next: (chunk: string) => {
        console.log('Received chunk:', chunk);
        // Update the assistant message by creating a new array with updated message
        this.messages.update(msgs => {
          const updatedMsgs = [...msgs];
          const lastMsg = updatedMsgs[updatedMsgs.length - 1];
          if (lastMsg && lastMsg.id === assistantMessageId) {
            updatedMsgs[updatedMsgs.length - 1] = {
              ...lastMsg,
              content: lastMsg.content + chunk
            };
          }
          return updatedMsgs;
        });
        this.shouldScroll = true;
      },
      error: (error: Error) => {
        // Handle errors by updating the assistant message with error info
        this.messages.update(msgs => {
          const updatedMsgs = [...msgs];
          const lastMsg = updatedMsgs[updatedMsgs.length - 1];
          if (lastMsg && lastMsg.id === assistantMessageId) {
            updatedMsgs[updatedMsgs.length - 1] = {
              ...lastMsg,
              content: `Error: ${error.message}. Please check if Ollama is running and try again.`
            };
          }
          return updatedMsgs;
        });
        this.isLoading.set(false);
        this.shouldScroll = true;
      },
      complete: () => {
        // Re-enable input when streaming completes
        this.isLoading.set(false);
        this.shouldScroll = true;
      }
    });
  }

  private scrollToBottom(): void {
    if (this.messageContainer) {
      try {
        const element = this.messageContainer.nativeElement;
        element.scrollTop = element.scrollHeight;
      } catch (err) {
        console.error('Scroll error:', err);
      }
    }
  }

  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substring(2, 11)}`;
  }
}
