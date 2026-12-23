import 'dotenv/config';
import app from './app.js';
import { connectDB } from './config/db.js';

for (const name of ['MONGO_URI', 'JWT_SECRET']) {
  if (!process.env[name]) {
    console.error(`${name} is missing. Copy .env.example to .env and fill it in.`);
    process.exit(1);
  }
}

const port = process.env.PORT || 5000;

connectDB()
  .then(() => console.log('MongoDB connected'))
  .catch((error) => console.error('MongoDB connection failed:', error.message));

app.listen(port, () => console.log(`API running on http://localhost:${port}`));

export default app;
