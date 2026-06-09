import React from 'react';
import Icon from './Icon';

export default function CertificatePreview({ data, onDownload }) {
  if (!data) return null;

  const formatDate = (dateStr) => {
    if (!dateStr) return '';
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  };

  return (
    <div className="w-full">
      {/* Outer Certificate Frame Container */}
      <div className="relative mx-auto w-full max-w-4xl overflow-hidden rounded-2xl border border-slate-200 bg-white p-4 shadow-xl md:p-8">
        
        {/* Certificate Decorative Border */}
        <div className="relative border-8 border-double border-amber-800 p-6 md:p-12">
          {/* Corner Ornaments */}
          <div className="absolute top-2 left-2 h-8 w-8 border-t-4 border-l-4 border-amber-800"></div>
          <div className="absolute top-2 right-2 h-8 w-8 border-t-4 border-r-4 border-amber-800"></div>
          <div className="absolute bottom-2 left-2 h-8 w-8 border-b-4 border-l-4 border-amber-800"></div>
          <div className="absolute bottom-2 right-2 h-8 w-8 border-b-4 border-r-4 border-amber-800"></div>

          {/* Background Watermark/Logo */}
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-5 select-none">
            <svg className="h-96 w-96 text-slate-900" fill="currentColor" viewBox="0 0 24 24">
              <path d="M12 2L1 21h22L12 2zm0 4l7.5 13h-15L12 6z"/>
            </svg>
          </div>

          {/* Certificate Content */}
          <div className="relative z-10 text-center">
            {/* Logo and Header */}
            <div className="flex flex-col items-center justify-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gradient-to-tr from-amber-600 to-yellow-400 text-white shadow-md">
                <Icon name="award" className="h-9 w-9" />
              </div>
              <h2 className="mt-4 font-serif text-xs font-bold tracking-widest text-amber-800 uppercase md:text-sm">
                Certificate of Excellence
              </h2>
              <div className="mt-1 h-[2px] w-24 bg-amber-600/30"></div>
            </div>

            {/* Main Title */}
            <h1 className="mt-8 font-serif text-3xl font-extrabold tracking-tight text-slate-800 md:text-5xl">
              INTERNSHIP CERTIFICATE
            </h1>
            <p className="mx-auto mt-4 max-w-md text-xs italic text-slate-500 md:text-sm">
              This certificate is proudly presented to
            </p>

            {/* Student Name */}
            <div className="my-6">
              <span className="inline-block border-b-2 border-amber-600 px-6 pb-2 font-serif text-2xl font-bold italic text-amber-900 md:text-4xl">
                {data.studentName}
              </span>
            </div>

            {/* Subtext */}
            <p className="mx-auto max-w-xl text-sm leading-relaxed text-slate-600 md:text-base">
              for successfully completing an internship as an{' '}
              <strong className="font-semibold text-slate-900">{data.internshipDomain}</strong> intern.
              The internship was conducted from{' '}
              <strong className="font-semibold text-slate-800">{formatDate(data.startDate)}</strong> to{' '}
              <strong className="font-semibold text-slate-800">{formatDate(data.endDate)}</strong>.
            </p>

            <p className="mx-auto mt-4 max-w-md text-xs text-slate-500">
              During this tenure, the candidate demonstrated exceptional diligence, professional behavior, and technical proficiency.
            </p>

            {/* Signatures & Seal */}
            <div className="mt-12 grid grid-cols-1 items-end gap-8 sm:grid-cols-3">
              {/* Left Sign */}
              <div className="flex flex-col items-center">
                <div className="h-10 font-serif text-lg italic text-slate-700">Sarah Jenkins</div>
                <div className="w-40 border-t border-slate-300"></div>
                <span className="mt-1 text-2xs font-medium tracking-wide text-slate-400 uppercase">
                  Program Coordinator
                </span>
              </div>

              {/* Gold Seal Badge */}
              <div className="flex justify-center py-2 sm:py-0">
                <div className="relative flex h-24 w-24 items-center justify-center rounded-full border-4 border-amber-500 bg-amber-50 shadow-md">
                  {/* Decorative ribbon */}
                  <div className="absolute -bottom-4 left-4 h-12 w-4 origin-top rotate-12 bg-amber-600 rounded-b"></div>
                  <div className="absolute -bottom-4 right-4 h-12 w-4 origin-top -rotate-12 bg-amber-600 rounded-b"></div>
                  
                  {/* Inner ring */}
                  <div className="flex h-18 w-18 flex-col items-center justify-center rounded-full border-2 border-dashed border-amber-600 text-center text-amber-800">
                    <span className="text-3xs font-extrabold tracking-widest uppercase">VERIFIED</span>
                    <Icon name="shield" className="mt-0.5 h-4 w-4 text-amber-600" />
                    <span className="mt-0.5 text-4xs font-bold text-amber-700">SECURE</span>
                  </div>
                </div>
              </div>

              {/* Right Sign */}
              <div className="flex flex-col items-center">
                <div className="h-10 font-serif text-lg italic text-slate-700">David Vance</div>
                <div className="w-40 border-t border-slate-300"></div>
                <span className="mt-1 text-2xs font-medium tracking-wide text-slate-400 uppercase">
                  Director of Engineering
                </span>
              </div>
            </div>

            {/* Footer Verification Info */}
            <div className="mt-12 flex flex-col items-center justify-between border-t border-slate-100 pt-6 text-2xs text-slate-400 sm:flex-row">
              <div className="flex items-center gap-1.5">
                <Icon name="shield" className="h-3.5 w-3.5 text-emerald-500" />
                <span>Verified Online Authenticity</span>
              </div>
              <div className="mt-2 font-mono sm:mt-0">
                ID: {data.certificateId}
              </div>
              <div className="mt-2 sm:mt-0">
                Issued: {formatDate(data.issuedAt || data.createdAt)}
              </div>
            </div>

          </div>
        </div>
      </div>

      {/* Action Buttons */}
      {onDownload && (
        <div className="mt-8 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <button
            onClick={onDownload}
            className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-amber-600 to-amber-700 px-8 py-3.5 text-sm font-semibold text-white shadow-lg shadow-amber-900/10 transition-all hover:scale-[1.02] hover:shadow-amber-900/20 active:scale-[0.98]"
          >
            <Icon name="download" className="h-4.5 w-4.5" />
            Download Printable Certificate (PDF)
          </button>
        </div>
      )}
    </div>
  );
}
