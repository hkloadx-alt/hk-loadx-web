
import Link from "next/link";

export default function RegisterPage() {
  return (
    <main className="min-h-screen bg-[#071426] px-4 py-16">
      <div className="mx-auto max-w-2xl">
        <h1 className="text-center text-3xl font-bold text-white">
          HK <span className="text-[#d4af57]">LOADX</span>
        </h1>

        <p className="mt-3 text-center text-gray-300">
          Choose your account option
        </p>

        <div className="mt-10 grid gap-6 sm:grid-cols-2">

          <Link
            href="/login"
            className="rounded-2xl border border-[#d4af57]/40 bg-[#10233b] p-8 text-center transition hover:border-[#d4af57] hover:bg-[#172e4b]"
          >
            <div className="text-4xl">🛡️</div>
            <h2 className="mt-4 text-xl font-bold text-white">
              Admin Login
            </h2>
            <p className="mt-2 text-sm text-gray-300">
              Authorized HK LOADX administrators only.
            </p>
          </Link>

          <Link
            href="/register/company"
            className="rounded-2xl border border-[#d4af57]/40 bg-[#10233b] p-8 text-center transition hover:border-[#d4af57] hover:bg-[#172e4b]"
          >
            <div className="text-4xl">🏢</div>
            <h2 className="mt-4 text-xl font-bold text-white">
              Company Registration
            </h2>
            <p className="mt-2 text-sm text-gray-300">
              Register your company and submit transport requirements.
            </p>
          </Link>

          <Link
            href="/register/transporter"
            className="rounded-2xl border border-[#d4af57]/40 bg-[#10233b] p-8 text-center transition hover:border-[#d4af57] hover:bg-[#172e4b]"
          >
            <div className="text-4xl">🚚</div>
            <h2 className="mt-4 text-xl font-bold text-white">
              Transporter Registration
            </h2>
            <p className="mt-2 text-sm text-gray-300">
              Register your transport business and manage your fleet.
            </p>
          </Link>

          <Link
            href="/register/driver"
            className="rounded-2xl border border-[#d4af57]/40 bg-[#10233b] p-8 text-center transition hover:border-[#d4af57] hover:bg-[#172e4b]"
          >
            <div className="text-4xl">🚛</div>
            <h2 className="mt-4 text-xl font-bold text-white">
              Driver Registration
            </h2>
            <p className="mt-2 text-sm text-gray-300">
              Register as an HK LOADX driver.
            </p>
          </Link>

        </div>

        <p className="mt-8 text-center text-sm text-gray-400">
          Connecting India. Delivering Trust.
        </p>
      </div>
    </main>
  );
}
