import { Component, Input, AfterViewChecked, OnChanges, ElementRef, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { marked } from 'marked';
import hljs from 'highlight.js';
import { Message } from '../../models/message.model';

@Component({
  selector: 'app-message',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './message.component.html',
  styleUrls: ['./message.component.css']
})
export class MessageComponent implements OnChanges, AfterViewChecked {
  @Input() message!: Message;
  @Input() isStreaming: boolean = false;
  @ViewChild('messageContent') messageContent?: ElementRef;

  renderedContent: SafeHtml = '';

  constructor(private sanitizer: DomSanitizer) {
    this.configureMarked();
  }

  ngOnChanges(): void {
    this.renderedContent = this.renderMarkdown(this.message.content);
  }

  ngAfterViewChecked(): void {
    if (this.messageContent) {
      const element = this.messageContent.nativeElement;
      const codeBlocks = element.querySelectorAll('pre code');
      codeBlocks.forEach((block: HTMLElement) => {
        if (!block.classList.contains('hljs')) {
          hljs.highlightElement(block);
        }
      });
    }
  }

  private configureMarked(): void {
    marked.setOptions({
      breaks: true,
      gfm: true
    });
  }

  private renderMarkdown(content: string): SafeHtml {
    try {
      const html = marked.parse(content) as string;
      return this.sanitizer.sanitize(1, html) || '';
    } catch (err) {
      console.error('Markdown parsing error:', err);
      return content;
    }
  }
}
