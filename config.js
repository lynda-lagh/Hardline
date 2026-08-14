// Discord details for the Buy button / Discord option.
//
// webhookUrl: paste the webhook URL from your Discord channel
//   (channel settings -> Integrations -> Webhooks -> New Webhook -> Copy URL).
//   A message with the item image, id, name and price is posted there.
//
// channelLink: the invite/link that opens your Discord server.
//   (Server settings -> Invites -> create invite, or the channel "Open in Discord" link).

const BUY_CONFIG = {
    webhookUrl: "https://discord.com/api/webhooks/1537624997202362379/9naPNM7pR015nZvNxd3E3R_tkqVO7KpJEtTZ1vn4cEt0fdr0tHFg5KrkhYEWGJ9EV9Qa",
    channelLink: "https://discord.gg/dsqxvmTGf"
};

// Admin access — two levels.
//
// password:       NORMAL admin (manage items, images, site name/slogan/logo).
// superPassword:  SUPER admin (everything, including payment methods,
//                 Discord links and other credentials).
//
// CHANGE THESE to your own passwords. They are readable in the page source,
// so this is meant for personal use — use strong passwords.

const ADMIN_CONFIG = {
    password: "admin123",
    superPassword: "jack123"
};

// Payment methods shown to buyers. Edit each method's details in the
// admin (Payment Methods panel): toggle it ON to show it, fill the fields,
// and save. Only enabled methods appear in the Buy popup.
//
// link: an optional website the buyer can open for that method.
// fields: the details the admin fills and the buyer sees.

const PAYMENT_METHODS = [{
        id: "d17",
        label: "D17 (e-Dinar)",
        badge: "D17",
        color: "#0f9d4a",
        short: "Send money via e-Dinar",
        link: "https://www.d17.tn",
        fields: [
            { key: "number", label: "D17 number", placeholder: "e.g. 22 123 456" },
            { key: "card", label: "Card number", placeholder: "e.g. 0123 4567 8910 1112" }
        ]
    },
    {
        id: "paypal",
        label: "PayPal",
        badge: "P",
        color: "#0070ba",
        short: "Pay via PayPal",
        fields: [
            { key: "email", label: "PayPal email", placeholder: "you@email.com" }
        ]
    },
    {
        id: "visa",
        label: "Visa / Bank card",
        badge: "V",
        color: "#1a1f71",
        short: "Pay by card",
        fields: [
            { key: "number", label: "Card number", placeholder: "e.g. 0123 4567 8910 1112" },
            { key: "owner", label: "Account holder", placeholder: "e.g. John Doe" }
        ]
    },
    {
        id: "crypto",
        label: "Crypto",
        badge: "₿",
        color: "#f7931a",
        short: "Pay with crypto",
        fields: [
            { key: "coin", label: "Coin / network", placeholder: "e.g. BTC (Bitcoin)" },
            { key: "address", label: "Wallet address", placeholder: "bc1q..." }
        ]
    }
];

// Cloudinary image storage.
//
// cloudName: your cloud name (public, safe to include).
// uploadPreset: an UNSIGNED upload preset created in your Cloudinary
//   dashboard (Console -> Settings -> Upload -> Upload presets -> Add
//   preset -> Signing mode: Unsigned). Copy the preset NAME here.
//
// NOTE: never put your API secret in this file. The secret is only used
// for signed uploads from a server and would be readable by anyone who
// opens the site. The unsigned preset is the safe way to upload from the
// browser, and it can be configured from the admin page too.

const CLOUDINARY_CONFIG = {
    cloudName: "qeoe9b4o",
    uploadPreset: ""
};