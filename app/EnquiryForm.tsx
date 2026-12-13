
"use client";

import { useState } from "react";

export default function EnquiryForm() {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setResult("");

    const form = event.currentTarget;
    const formData = new FormData(form);

    const payload = {
      enquiryType: formData.get("enquiryType"),
      fullName: formData.get("fullName"),
      mobile: formData.get("mobile"),
      email: formData.get("email"),
      message: formData.get("message"),
    };

    try {
      const response = await fetch("/api/enquiries", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.message || "Enquiry submission failed.");
      }

      setResult("success");
      form.reset();
    } catch (error) {
      setResult(
        error instanceof Error
          ? error.message
          : "Something went wrong. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="lx-enquiry-form" onSubmit={handleSubmit}>
      <label>
        Enquiry Type
        <select name="enquiryType" required defaultValue="">
          <option value="" disabled>Select enquiry type</option>
          <option value="Company">Company / Load Requirement</option>
          <option value="Driver">Driver Registration</option>
          <option value="Transporter">Transport Partner</option>
          <option value="Other">Other Enquiry</option>
        </select>
      </label>

      <label>
        Full Name
        <input
          name="fullName"
          type="text"
          placeholder="Enter your full name"
          required
        />
      </label>

      <label>
        Mobile Number
        <input
          name="mobile"
          type="tel"
          placeholder="Enter mobile number"
          required
        />
      </label>

      <label>
        Email Address
        <input
          name="email"
          type="email"
          placeholder="Enter email address"
        />
      </label>

      <label>
        Your Message
        <textarea
          name="message"
          rows={4}
          placeholder="Tell us about your requirement"
          required
        />
      </label>

      <button
        type="submit"
        className="lx-btn lx-btn-gold"
        disabled={loading}
      >
        {loading ? "Submitting..." : "Submit Enquiry"}
      </button>

      {result === "success" && (
        <p role="status" style={{ color: "green" }}>
          Your enquiry has been submitted successfully!
        </p>
      )}

      {result !== "" && result !== "success" && (
        <p role="alert" style={{ color: "red" }}>
          {result}
        </p>
      )}

      <small>
        Your enquiry will be securely submitted to HK LOADX.
      </small>
    </form>
  );
}
