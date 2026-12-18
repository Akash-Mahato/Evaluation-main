const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const env = require('./config/env');
const routes = require('./routes');
const { UPLOAD_DIR } = require('./middleware/upload');
const { notFound, errorHandler } = require('./middleware/errorHandler');

// The built web app (`npm run build`). When it exists, the server serves it too, so one deployment is enough.
const CLIENT_DIST = path.resolve(__dirname, '../../client/dist');

// The app previews pasted images and voice notes from blob: URLs, which helmet's default policy would block
const contentSecurityPolicy = {
	directives: {
		...helmet.contentSecurityPolicy.getDefaultDirectives(),
		'img-src': ["'self'", 'data:', 'blob:'],
		'media-src': ["'self'", 'blob:'],
	},
};

const createApp = () => {
	const app = express();
	app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' }, contentSecurityPolicy }));
	app.use(cors({ origin: env.clientOrigins, credentials: true }));
	app.use(express.json({ limit: '100kb' }));
	// Uploaded files: never let a browser guess a type and run it
	app.use('/uploads', express.static(UPLOAD_DIR, { setHeaders: (res) => res.setHeader('X-Content-Type-Options', 'nosniff') }));
	app.use('/api', routes);

	if (env.isProd && fs.existsSync(CLIENT_DIST)) {
		app.use(express.static(CLIENT_DIST));
		// Any other page address belongs to the web app's router (for example /chats/<id>); API and file paths keep their own 404
		app.get(/^\/(?!api\/|uploads\/)/, (_req, res) => res.sendFile(path.join(CLIENT_DIST, 'index.html')));
	}

	app.use(notFound);
	app.use(errorHandler);
	return app;
};

module.exports = createApp;
