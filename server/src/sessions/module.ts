import { registerRoutes } from '../app.ts'
import { sessionRoutes } from './routes.ts'
import { presenceRoutes } from './presence.ts'

registerRoutes(sessionRoutes)
registerRoutes(presenceRoutes)
