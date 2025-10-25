import { saveMessage, getHistory, resetSession } from "./src/services/redis";

(async () => {
  await resetSession("test-session");
  await saveMessage("test-session", "user", "Hello world");
  const history = await getHistory("test-session");
  console.log("History:", history);
})();
