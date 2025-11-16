import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';
import { marked } from 'marked';

// Configure marked library options
marked.setOptions({
  breaks: true,
  gfm: true
});

bootstrapApplication(App, appConfig)
  .catch((err) => console.error(err));
