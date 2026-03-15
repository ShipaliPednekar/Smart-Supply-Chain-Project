// src/utils/sendEmail.js
import emailjs from "emailjs-com";

const sendEmail = (item_name, stock, category, senderRole) => {
  // Allowed role mapping with multiple recipients
  const allowedRoles = {
    Admin: {
      recipients: ["pednekarsahil032@gmail.com"], // Admin → Manager
    },
    Manager: {
      recipients: [
        "pednekarudaypednekar@gmail.com",
        "rekharastekar12@gmail.com",
        "deekshashirodkar40@gmail.com",
      ], // Manager → Vendors
    },
    Vendor: null, // Vendor cannot send
  };

  // Check role
  if (!allowedRoles[senderRole]) {
    alert(`🚫 ${senderRole} is not allowed to send emails`);
    return Promise.reject(new Error("Permission denied"));
  }

  // Detect High Priority (out of stock)
  const isHighPriority = stock === 0;

  // Loop through all recipients and send emails
  const sendPromises = allowedRoles[senderRole].recipients.map((email_to) => {
    const templateParams = {
      item_name,
      stock,
      category,
      email_to, // dynamically set for each recipient
      senderRole,
      recipientRole: senderRole === "Admin" ? "Manager" : "Vendor",
      priority: isHighPriority
        ? "🚨 HIGH PRIORITY (Out of Stock)"
        : "⚠️ Low Stock",
      name: "Smart Supply Chain System",
    };

    return emailjs.send(
      process.env.REACT_APP_EMAILJS_SERVICE_ID,
      process.env.REACT_APP_EMAILJS_TEMPLATE_ID,
      templateParams,
      process.env.REACT_APP_EMAILJS_USER_ID
    );
  });

  // Wait for all emails to be sent
  return Promise.all(sendPromises)
    .then(() => {
      alert(
        `${isHighPriority ? "🚨 High Priority Alert!" : "📧 Low Stock Alert"}\n\n` +
          `${senderRole} sent alert for ${item_name} (${category}) → ${
            senderRole === "Admin" ? "Manager(s)" : "Vendor(s)"
          }`
      );
      console.log("SUCCESS! Emails sent to all recipients.");
    })
    .catch((err) => {
      alert("❌ Failed to send email. Check console for details.");
      console.error("FAILED...", err);
    });
};

export default sendEmail;
