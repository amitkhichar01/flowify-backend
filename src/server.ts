import "./config/env.ts";
import createApp from "./app.ts";
import connectDB from "./config/db.ts";
import env from "./config/env.ts";

const PORT = env.PORT;

await connectDB();

const app = createApp();

app.listen(PORT, () => {
  console.log(`server running on http://localhost:${PORT}`);
});
