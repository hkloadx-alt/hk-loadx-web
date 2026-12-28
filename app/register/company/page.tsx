
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "../../../lib/supabase/client";

export default function CompanyRegistrationPage() {
  const supabase = createClient();
  const router = useRouter();

  const [companyName, setCompanyName] = useState("");
  const [contactPerson, setContactPerson] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    const prefilledEmail = new URLSearchParams(window.location.search).get("email");
    if (prefilledEmail) setEmail(prefilledEmail.trim().toLowerCase());
  }, []);
  const [password, setPassword] = useState("");
  const [gstin, setGstin] = useState("");
  const [address, setAddress] = useState("");
  const [language, setLanguage] = useState("en");
  const [acceptedPolicies, setAcceptedPolicies] = useState(false);

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setErrorMessage("");

    if (!acceptedPolicies) {
      setErrorMessage("Please accept the Terms & Conditions and Privacy Policy.");
      return;
    }
    if (!/^[0-9]{10}$/.test(phone.trim())) {
      setErrorMessage("Please enter a valid 10-digit mobile number.");
      return;
    }

    if (password.length < 8) {
      setErrorMessage("Password must contain at least 8 characters.");
      return;
    }

    setLoading(true);

    try {
      // Guest OTP verification creates an authenticated pending profile.
      // Reuse that verified session instead of attempting a duplicate sign-up.
      const { data: { user: currentUser } } = await supabase.auth.getUser();

      if (currentUser?.email) {
        const sessionEmail = currentUser.email.trim().toLowerCase();
        const registrationEmail = email.trim().toLowerCase();
        if (sessionEmail !== registrationEmail) {
          const maskEmail = (value: string) => {
            const [local, domain] = value.split("@");
            if (!local || !domain) return "unavailable";
            return `${local.slice(0, 1)}***@${domain}`;
          };
          throw new Error(
            `Verified session email (${maskEmail(sessionEmail)}) does not match registration email (${maskEmail(registrationEmail)}). Please reopen the accepted quote link and verify the OTP using the same email.`
          );
        }

        const { error: passwordError } = await supabase.auth.updateUser({
          password,
          data: {
            full_name: contactPerson.trim(),
            phone: phone.trim(),
            preferred_language: language,
            account_type: "company",
            company_name: companyName.trim(),
            gstin: gstin.trim(),
            address: address.trim(),
            accepted_terms: true,
            accepted_privacy_policy: true,
            accepted_policies_at: new Date().toISOString(),
            accepted_policies_version: "2026-12-19",
          },
        });
        if (passwordError) throw passwordError;

        const { error: registrationError } = await supabase.rpc("complete_guest_company_registration", {
          p_company_name: companyName.trim(),
          p_contact_person: contactPerson.trim(),
          p_phone: phone.trim(),
          p_gstin: gstin.trim(),
          p_address: address.trim(),
          p_language: language,
        });
        if (registrationError) throw registrationError;

        setMessage("Company account activated successfully. Your accepted quote is now linked to your Company Dashboard.");
        router.replace("/company");
        router.refresh();
        setCompanyName("");
        setContactPerson("");
        setPhone("");
        setEmail("");
        setPassword("");
        setGstin("");
        setAddress("");
        setLanguage("en");
        setAcceptedPolicies(false);
        return;
      }

      const { error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/login`,
          data: {
            full_name: contactPerson.trim(),
            phone: phone.trim(),
            preferred_language: language,
            account_type: "company",
            company_name: companyName.trim(),
            gstin: gstin.trim(),
            address: address.trim(),
            accepted_terms: true,
            accepted_privacy_policy: true,
            accepted_policies_at: new Date().toISOString(),
            accepted_policies_version: "2026-12-19",
          },
        },
      });

      if (error) throw error;

      setMessage(
        "Registration submitted successfully! Please check your email and confirm your email address. After email verification, you can log in directly to your Company Dashboard. No Admin approval is required."
      );

      setCompanyName("");
      setContactPerson("");
      setPhone("");
      setEmail("");
      setPassword("");
      setGstin("");
      setAddress("");
      setLanguage("en");
      setAcceptedPolicies(false);
    } catch (error: unknown) {
      setErrorMessage(
        error instanceof Error ? error.message : "Registration failed. Please try again."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <main style={{
      minHeight: "100vh",
      background: "#061426",
      color: "#fff",
      padding: "45px 18px",
      fontFamily: "Arial, sans-serif"
    }}>
      <div style={{
        maxWidth: "620px",
        margin: "0 auto",
        background: "#0b1d33",
        border: "1px solid rgba(212,175,55,.35)",
        borderRadius: "16px",
        padding: "30px 24px",
        boxShadow: "0 15px 45px rgba(0,0,0,.3)"
      }}>
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <div style={{
            color: "#d4af37",
            fontSize: "28px",
            fontWeight: 800,
            letterSpacing: "2px"
          }}>
            HK LOADX
          </div>
          <h1 style={{ fontSize: "25px", margin: "12px 0 8px" }}>
            Company Registration
          </h1>
          <p style={{ color: "#aab8c9", fontSize: "14px" }}>
            Register your company with HK LOADX
          </p>
        </div>

        {message && (
          <div style={{
            background: "#123b2d",
            border: "1px solid #27966a",
            color: "#b8f5d5",
            padding: "14px",
            borderRadius: "9px",
            marginBottom: "18px",
            lineHeight: 1.6
          }}>
            {message}
          </div>
        )}

        {errorMessage && (
          <div style={{
            background: "#451d25",
            border: "1px solid #c65b68",
            color: "#ffd1d5",
            padding: "13px",
            borderRadius: "9px",
            marginBottom: "18px"
          }}>
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={{
            display: "grid",
            gridTemplateColumns: "1fr",
            gap: "15px"
          }}>
            {[
              {
                label: "Company Name *",
                value: companyName,
                set: setCompanyName,
                placeholder: "Enter registered company name"
              },
              {
                label: "Contact Person Name *",
                value: contactPerson,
                set: setContactPerson,
                placeholder: "Enter contact person name"
              },
              {
                label: "Mobile Number *",
                value: phone,
                set: setPhone,
                placeholder: "10-digit mobile number"
              },
              {
                label: "Email Address *",
                value: email,
                set: setEmail,
                placeholder: "company@example.com",
                type: "email"
              },
              {
                label: "Password *",
                value: password,
                set: setPassword,
                placeholder: "Minimum 8 characters",
                type: "password"
              },
              {
                label: "GSTIN (Optional)",
                value: gstin,
                set: setGstin,
                placeholder: "Enter GSTIN if available"
              }
            ].map((field) => (
              <label key={field.label} style={{
                display: "block",
                color: "#e8edf4",
                fontSize: "14px",
                fontWeight: 600
              }}>
                {field.label}
                <input
                  type={field.type || "text"}
                  value={field.value}
                  onChange={(e) => field.set(
                    field.label.startsWith("GSTIN")
                      ? e.target.value.toUpperCase()
                      : e.target.value
                  )}
                  placeholder={field.placeholder}
                  required={!field.label.includes("Optional")}
                  minLength={field.type === "password" ? 8 : undefined}
                  maxLength={field.label.startsWith("Mobile") ? 10 : undefined}
                  inputMode={field.label.startsWith("Mobile") ? "numeric" : undefined}
                  style={inputStyle}
                />
              </label>
            ))}

            <label style={{
              display: "block",
              color: "#e8edf4",
              fontSize: "14px",
              fontWeight: 600
            }}>
              Business Address *
              <textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Enter complete business address"
                required
                rows={3}
                style={{ ...inputStyle, resize: "vertical" }}
              />
            </label>

            <label style={{
              display: "block",
              color: "#e8edf4",
              fontSize: "14px",
              fontWeight: 600
            }}>
              Preferred Language
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                style={inputStyle}
              >
                <option value="en">English</option>
                <option value="hi">Hindi</option>
                <option value="mr">Marathi</option>
                <option value="gu">Gujarati</option>
                <option value="pa">Punjabi</option>
                <option value="bn">Bengali</option>
                <option value="ta">Tamil</option>
                <option value="te">Telugu</option>
                <option value="kn">Kannada</option>
                <option value="ml">Malayalam</option>
                <option value="or">Odia</option>
                <option value="as">Assamese</option>
              </select>
            </label>
          </div>

          <label style={{
            display: "flex",
            alignItems: "flex-start",
            gap: "10px",
            marginTop: "20px",
            marginBottom: "18px",
            color: "#dbe4ef",
            fontSize: "13px",
            lineHeight: 1.7,
            cursor: "pointer"
          }}>
            <input
              type="checkbox"
              checked={acceptedPolicies}
              onChange={(e) => setAcceptedPolicies(e.target.checked)}
              required
              style={{ marginTop: "4px", accentColor: "#d4af37" }}
            />
            <span>
              I agree to the{" "}
              <Link href="/terms" target="_blank" style={{ color: "#e3bd50", textDecoration: "underline" }}>
                Terms &amp; Conditions
              </Link>
              {" "}and{" "}
              <Link href="/privacy" target="_blank" style={{ color: "#e3bd50", textDecoration: "underline" }}>
                Privacy Policy
              </Link>.
            </span>
          </label>
          <button
            type="submit"
            disabled={loading}
            style={{
              width: "100%",
              marginTop: "24px",
              padding: "15px",
              border: "none",
              borderRadius: "9px",
              background: loading ? "#8c783c" : "#d4af37",
              color: "#071426",
              fontSize: "16px",
              fontWeight: 800,
              cursor: loading ? "not-allowed" : "pointer"
            }}
          >
            {loading ? "Submitting..." : "Register Company"}
          </button>
        </form>

        <div style={{
          textAlign: "center",
          marginTop: "22px",
          fontSize: "14px",
          color: "#aab8c9",
          lineHeight: 2
        }}>
          Already registered? <Link href="/login" style={{ color: "#e3bd50" }}>Login</Link>
          <br />
          <Link href="/register" style={{ color: "#e3bd50" }}>
            Back to Registration Options
          </Link>
        </div>
      </div>
    </main>
  );
}

const inputStyle: React.CSSProperties = {
  display: "block",
  width: "100%",
  boxSizing: "border-box",
  marginTop: "7px",
  padding: "13px",
  background: "#071629",
  color: "#fff",
  border: "1px solid #34465c",
  borderRadius: "8px",
  fontSize: "14px",
  outline: "none"
};
