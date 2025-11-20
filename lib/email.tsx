import { Resend } from "resend"

const resend = new Resend(process.env.RESEND_API_KEY)

export interface EmailReminderData {
  userEmail: string
  itemName: string
  itemPrice: number
  currency: string
  itemType: "essential" | "impulsive"
  reminderType: "first" | "reconsider"
  itemNote?: string
}

export async function sendWishlistReminderEmail(data: EmailReminderData) {
  const { userEmail, itemName, itemPrice, currency, itemType, reminderType, itemNote } = data

  const isFirstReminder = reminderType === "first"
  const subject = isFirstReminder
    ? `Remember: ${itemName} from your LifeTrack wishlist`
    : `Reconsidering: ${itemName} - Still want it?`

  const reminderMessage =
    itemType === "essential"
      ? `Just a friendly reminder about this item you wanted!`
      : isFirstReminder
        ? `Do you still really need this?`
        : `Would future you be happy with this purchase?`

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <style>
          body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f5f5f5; }
          .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #1dd1a1 0%, #00d2d3 100%); padding: 40px 20px; color: white; text-align: center; }
          .header h1 { margin: 0; font-size: 28px; }
          .content { padding: 40px 20px; }
          .item-card { background: #f9f9f9; border-left: 4px solid #1dd1a1; padding: 20px; border-radius: 8px; margin: 20px 0; }
          .item-name { font-size: 20px; font-weight: bold; color: #333; margin: 0; }
          .item-details { color: #666; margin: 10px 0 0 0; font-size: 14px; }
          .price { font-size: 24px; font-weight: bold; color: #1dd1a1; margin: 15px 0; }
          .message { color: #555; line-height: 1.6; margin: 20px 0; }
          .cta-button { display: inline-block; background: linear-gradient(135deg, #1dd1a1 0%, #00d2d3 100%); color: white; padding: 12px 30px; border-radius: 24px; text-decoration: none; font-weight: bold; margin: 20px 0; }
          .footer { background: #f5f5f5; padding: 20px; text-align: center; font-size: 12px; color: #999; border-top: 1px solid #eee; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>LifeTrack Wishlist Reminder</h1>
          </div>
          <div class="content">
            <p>Hi,</p>
            <p>${reminderMessage}</p>
            
            <div class="item-card">
              <p class="item-name">${itemName}</p>
              <p class="item-details">Type: ${itemType === "essential" ? "Essential Item" : "Impulsive Item"}</p>
              ${itemNote ? `<p class="item-details">Note: ${itemNote}</p>` : ""}
              <div class="price">${itemPrice.toLocaleString()} ${currency}</div>
            </div>

            <p class="message">
              ${
                isFirstReminder
                  ? itemType === "essential"
                    ? "This item is important to you. If you still need it and have the budget, go ahead and make the purchase!"
                    : "You've been waiting a few days. Take a moment to think - do you still really need this item? Or was it just a passing desire?"
                  : "It's been a week since you reconsidered this. How are you feeling about it now? Sometimes taking time helps us make better decisions."
              }
            </p>

            <a href="${process.env.NEXT_PUBLIC_APP_URL || "https://app.lifetrack.com"}" class="cta-button">
              View in LifeTrack
            </a>

            <p style="color: #999; font-size: 12px; margin-top: 30px;">
              ${isFirstReminder ? "First reminder" : "Second reminder"} • ${new Date().toLocaleDateString()}
            </p>
          </div>
          <div class="footer">
            <p>LifeTrack • Smart Financial Management</p>
            <p>Helping you make mindful purchasing decisions</p>
          </div>
        </div>
      </body>
    </html>
  `

  try {
    const result = await resend.emails.send({
      from: "LifeTrack Reminders <reminders@lifetrack.app>",
      to: userEmail,
      subject,
      html: htmlContent,
    })

    return result
  } catch (error) {
    console.error("Error sending email:", error)
    throw error
  }
}

export async function logEmailInDatabase(
  supabaseClient: any,
  userId: string,
  wishlistId: string | null,
  emailType: string,
  recipientEmail: string,
  subject: string,
  status = "sent",
) {
  try {
    const { error } = await supabaseClient.from("email_logs").insert({
      user_id: userId,
      wishlist_id: wishlistId,
      email_type: emailType,
      recipient_email: recipientEmail,
      subject,
      status,
    })

    if (error) {
      console.error("Error logging email:", error)
      throw error
    }
  } catch (error) {
    console.error("Failed to log email to database:", error)
  }
}
