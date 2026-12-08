import { prisma } from '@/lib/prisma';
import { notFound } from 'next/navigation';

export const dynamic = 'force-dynamic';

export default async function VerifyPage(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;

  const certificate = await prisma.certificate.findUnique({
    where: {
      certificateId: params.id,
    },
  });

  if (!certificate) {
    notFound();
  }

  let webinar = null;
  if (certificate.webinarId) {
    webinar = await prisma.webinar.findUnique({
      where: { webinarId: certificate.webinarId },
    });
  }

  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 bg-aihn-slate text-aihn-navy">
      <div className="bg-white p-8 md:p-12 rounded-3xl shadow-2xl max-w-2xl w-full border-t-8 border-aihn-orange text-center space-y-8">
        <div className="space-y-3">
          <div className="flex justify-center mb-2">
            <img src="/aihn-logo.jpg" alt="AIHN" className="h-10 w-auto object-contain" />
          </div>
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-green-100 text-green-600 mb-2">
            <svg className="w-10 h-10" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 13l4 4L19 7"></path>
            </svg>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-aihn-blue">AIHN Verified Credential</h1>
          <p className="opacity-75">
            This certificate is valid and officially recognized by AIHN (Association of Industrial Hygienists, Nigeria).
          </p>
        </div>

        <div className="bg-aihn-slate p-6 rounded-2xl text-left border border-gray-100 space-y-4">
          <div>
            <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Recipient Name</p>
            <p className="text-xl font-bold text-aihn-navy">{certificate.name}</p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Topic / Certification</p>
              <p className="font-medium">{certificate.courseName}</p>
            </div>
            <div>
              <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Issue Date</p>
              <p className="font-medium">{certificate.issueDate.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}</p>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Credential ID</p>
            <p className="font-mono bg-white px-3 py-1.5 rounded-lg border border-gray-200 mt-1 inline-block text-sm">
              {certificate.certificateId}
            </p>
          </div>

          {webinar && (
            <div className="pt-4 border-t border-gray-200 mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">PDC / Event Topic</p>
                <p className="font-medium text-lg text-aihn-blue">{webinar.webinarName}</p>
              </div>
              {webinar.conferenceTheme && (
                <div className="sm:col-span-2">
                  <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Conference Theme</p>
                  <p className="font-medium text-aihn-navy">{webinar.conferenceTheme}</p>
                </div>
              )}
              {webinar.presentedBy && (
                <div className="sm:col-span-2">
                  <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Presented By</p>
                  <p className="font-medium text-aihn-navy">{webinar.presentedBy}</p>
                </div>
              )}
              {webinar.facilitator && (
                <div className="sm:col-span-2">
                  <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">
                    {webinar.facilitator.includes('\n') ? 'Facilitators' : 'Facilitator'}
                  </p>
                  <div className="font-medium text-aihn-navy space-y-0.5">
                    {webinar.facilitator
                      .split(/\r?\n/)
                      .map((line) => line.trim())
                      .filter(Boolean)
                      .map((line, idx) => (
                        <p key={idx}>{line}</p>
                      ))}
                  </div>
                </div>
              )}
              {webinar.presentationDate && (
                <div>
                  <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">Event Date</p>
                  <p className="font-medium">{webinar.presentationDate}</p>
                </div>
              )}
              {webinar.contactHours && (
                <div>
                  <p className="text-sm font-semibold opacity-50 uppercase tracking-wider">CPD Credits</p>
                  <p className="font-medium text-aihn-orange">{webinar.contactHours}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="pt-4 border-t border-gray-100">
          <p className="text-xs opacity-50">
            Powered by Association of Industrial Hygienists, Nigeria (AIHN) &bull; www.aihn.org
          </p>
        </div>
      </div>
    </main>
  );
}
