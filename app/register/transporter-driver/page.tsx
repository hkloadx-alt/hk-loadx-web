import TransporterDriverRegistrationForm from "./TransporterDriverRegistrationForm";

export const instant = false;

export default async function TransporterDriverRegistrationPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string }>;
}) {
  const { token } = await searchParams;
  const safeToken = token && /^[0-9a-f-]{36}$/i.test(token) ? token : "";
  return <TransporterDriverRegistrationForm token={safeToken} />;
}
