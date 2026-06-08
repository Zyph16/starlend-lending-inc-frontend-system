import { useState } from 'react';
import ScreenModal from './ScreenModal';

function EditRecordModal({
  onRequestClose,
  disableCloseButton = false,
  eyebrow,
  title,
  description,
  headerAction = null,
  sidePanelContent = null,
  sections = [],
  sectionContent = {},
  footerContent = null,
  maxWidthClass = 'max-w-6xl'
}) {
  const [openSectionKeys, setOpenSectionKeys] = useState(() =>
    new Set(
      sections.filter((section) => section.defaultOpen).map((section) => section.key)
    )
  );

  function toggleSection(sectionKey) {
    setOpenSectionKeys((current) => {
      const next = new Set(current);

      if (next.has(sectionKey)) {
        next.delete(sectionKey);
      } else {
        next.add(sectionKey);
      }

      return next;
    });
  }

  return (
    <ScreenModal
      zIndexClass="z-[85]"
      onRequestClose={onRequestClose}
      disableCloseButton={disableCloseButton}
    >
      <div className={`flex w-full ${maxWidthClass} flex-col gap-4 lg:flex-row lg:items-stretch`}>
        <div
          className={`relative flex max-h-[92vh] min-w-0 flex-1 flex-col overflow-hidden rounded-[34px] border border-slate-200 bg-white shadow-[0_32px_96px_rgba(15,23,42,0.22)]`}
        >
          <div className="border-b border-slate-200 bg-[linear-gradient(180deg,#ffffff,#f8fafc)] px-6 py-5 pr-24 sm:px-8">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="max-w-3xl">
                <p className="text-xs font-semibold uppercase tracking-[0.18em] text-emerald-600">
                  {eyebrow}
                </p>
                <h3 className="mt-2 text-2xl font-semibold tracking-tight text-slate-900">
                  {title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-500">{description}</p>
              </div>
              {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto bg-slate-50/70 px-6 py-5 sm:px-8">
            <div className="grid gap-6">
              {sections.map((section) => {
                const isOpen = openSectionKeys.has(section.key);
                const content = sectionContent[section.key];

                if (!content) {
                  return null;
                }

                return (
                  <section
                    key={section.key}
                    className="overflow-hidden rounded-[26px] border border-slate-200 bg-white shadow-[0_18px_50px_rgba(15,23,42,0.08)]"
                  >
                    <button
                      type="button"
                      className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50 sm:px-6"
                      onClick={() => toggleSection(section.key)}
                    >
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-slate-500">
                          Section
                        </p>
                        <h4 className="mt-1 text-lg font-semibold text-slate-900">
                          {section.title}
                        </h4>
                      </div>
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-lg text-slate-500 transition ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      >
                        ⌄
                      </span>
                    </button>

                    {isOpen ? (
                      <div className="border-t border-slate-200 px-5 py-5 sm:px-6">{content}</div>
                    ) : null}
                  </section>
                );
              })}
            </div>
          </div>

          <div className="border-t border-slate-200 bg-white/95 px-6 py-4 shadow-[0_-16px_40px_rgba(15,23,42,0.06)] backdrop-blur sm:px-8">
            <div className="flex flex-wrap items-center justify-end gap-3">{footerContent}</div>
          </div>
        </div>

        {sidePanelContent ? (
          <aside className="w-full overflow-hidden rounded-[34px] border border-slate-200 bg-white shadow-[0_32px_96px_rgba(15,23,42,0.18)] lg:h-[92vh] lg:w-[324px]">
            <div className="h-full overflow-y-auto bg-[linear-gradient(180deg,#ffffff,#f8fafc)] p-5 sm:p-6">
              {sidePanelContent}
            </div>
          </aside>
        ) : null}
      </div>
    </ScreenModal>
  );
}

export default EditRecordModal;
