// Quicktrace first, before Angular: it has to observe from the start. The Angular
// CLI doesn't take Vite plugins, so this is the no-plugin setup: no template
// annotations, but every browser-level measurement and source-mapped stacks.
import 'quicktrace/auto';
import { bootstrapApplication } from '@angular/platform-browser';
import { appConfig } from './app/app.config';
import { App } from './app/app';

bootstrapApplication(App, appConfig).catch((err) => console.error(err));
