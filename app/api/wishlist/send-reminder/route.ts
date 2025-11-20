import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"
import { sendWishlistReminderEmail, logEmailInDatabase } from "@/lib/email"

export async function POST(request: NextRequest) {
  try {
    const cookieStore = await cookies()
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll()
          },
          setAll(cookiesToSet) {
            try {
              cookiesToSet.forEach(({ name, value, options }) => {
                cookieStore.set(name, value, options)
              })
            } catch (error) {
              // Handle error if needed
            }
          },
        },
      },
    )

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const { wishlistId, itemName, itemPrice, currency, itemType, reminderType, itemNote } = body

    if (!wishlistId || !itemName || !itemPrice || !reminderType) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("email")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return NextResponse.json({ error: "Could not retrieve user profile" }, { status: 400 })
    }

    const emailResult = await sendWishlistReminderEmail({
      userEmail: profile.email,
      itemName,
      itemPrice,
      currency,
      itemType,
      reminderType,
      itemNote,
    })

    if (emailResult.error) {
      console.error("Resend error:", emailResult.error)
      return NextResponse.json({ error: "Failed to send email" }, { status: 500 })
    }

    const emailColumnName = reminderType === "first" ? "reminder_email_sent" : "reconsider_email_sent"
    const { error: updateError } = await supabase
      .from("wishlist")
      .update({
        [emailColumnName]: true,
        email_sent_at: new Date().toISOString(),
      })
      .eq("id", wishlistId)
      .eq("user_id", user.id)

    if (updateError) {
      console.error("Error updating wishlist:", updateError)
    }

    await logEmailInDatabase(
      supabase,
      user.id,
      wishlistId,
      `wishlist_reminder_${reminderType}`,
      profile.email,
      `${reminderType === "first" ? "First reminder" : "Reconsider"}: ${itemName}`,
      "sent",
    )

    return NextResponse.json(
      {
        success: true,
        message: "Reminder email sent successfully",
        emailId: emailResult.id,
      },
      { status: 200 },
    )
  } catch (error) {
    console.error("API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
