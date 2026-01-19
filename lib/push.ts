import webPush from "web-push";

const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY as string;
const privateKey = process.env.VAPID_PRIVATE_KEY as string;

if (publicKey && privateKey) {
  webPush.setVapidDetails("mailto:admin@youbuddy.local", publicKey, privateKey);
}

export { webPush };
