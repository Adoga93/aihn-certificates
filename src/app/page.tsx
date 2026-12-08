import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center py-24 px-6 bg-aihn-slate text-aihn-navy gap-10 font-sans">
      <div className="text-center space-y-4 max-w-2xl">
        <div className="inline-flex items-center justify-center bg-white px-6 py-3 rounded-2xl shadow-sm border border-aihn-blue/10 mb-2">
          <img
            src="/aihn-logo.jpg"
            alt="AIHN — Association of Industrial Hygienists, Nigeria"
            className="h-14 w-auto object-contain"
          />
        </div>
        <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight text-aihn-blue">
          AIHN <span className="text-aihn-orange">Certificate Portal</span>
        </h1>
        <p className="text-lg opacity-80 leading-relaxed">
          Official certificate generation and QR verification portal for the{" "}
          <span className="font-semibold text-aihn-navy">
            Association of Industrial Hygienists, Nigeria
          </span>
          .
        </p>
      </div>

      <div className="flex flex-col items-center w-full max-w-lg mt-2">
        <div className="bg-white p-10 rounded-3xl shadow-[0_8px_30px_rgb(0,0,0,0.06)] ring-1 ring-aihn-blue/10 border-t-4 border-aihn-orange flex flex-col justify-between w-full text-center">
          <div>
            <h2 className="text-3xl font-bold mb-3 text-aihn-navy">Admin Portal</h2>
            <p className="text-base opacity-75 mb-10 leading-relaxed">
              Manage PDCs and webinars, customize conference themes, signatories, dates, and CPD minutes, and generate participant claim links and QR codes.
            </p>
          </div>
          <Link
            href="/admin"
            className="w-full inline-block text-center bg-aihn-blue text-white px-8 py-4 rounded-xl font-bold text-lg hover:bg-aihn-navy hover:shadow-xl transition-all duration-300"
          >
            Access Dashboard
          </Link>
        </div>
      </div>
    </main>
  );
}
