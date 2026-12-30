// Quicktrace must start before Angular; the Angular CLI doesn't take Vite plugins.
import 'quicktrace/auto'
import { bootstrapApplication } from '@angular/platform-browser'
import { App } from './app/app'
import { appConfig } from './app/app.config'

bootstrapApplication(App, appConfig).catch((err) => console.error(err))
