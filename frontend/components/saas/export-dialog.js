'use client';
import { tw, twElement } from '@/lib/tailwind';
import {useState} from 'react';
import {FileSpreadsheet, FileText, Download, LoaderCircle, ShieldCheck} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {downloadCsv, downloadPdf, reportData} from '@/lib/export-data';

/** Inner dialog content; the calling page owns its accessible modal shell. */
export function ExportOptions({resource, rows, workspaceName, locale = 'en', onClose}) {
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const arabic = locale === 'ar';
  const report = reportData(resource, rows, locale);
  async function run(format) {
    if (busy) return;
    setBusy(format); setError('');
    try {
      if (format === 'csv') downloadCsv(resource, rows, locale);
      else await downloadPdf(resource, rows, {workspaceName, locale});
      onClose?.();
    } catch (cause) {setError(cause.message || (arabic ? 'تعذر تصدير التقرير' : 'The report could not be exported'));}
    finally {setBusy('');}
  }
  return <div className={twElement("div", "export-options")} dir={arabic ? 'rtl' : 'ltr'}>
    <div className={twElement("div", "export-summary")}><span className={twElement("span", "form-icon")}><Download size={23}/></span><div><strong>{report.title}</strong><p className={twElement("p")}>{arabic ? `تصدير ${rows.length} سجل من النتائج المعروضة` : `Export ${rows.length} ${rows.length === 1 ? 'record' : 'records'} from the current results`}</p></div></div>
    <div className={twElement("div", "export-format-grid")}>
      <button type="button" className={twElement("button", "export-format-card")} disabled={!!busy} onClick={() => run('pdf')}><FileText size={26}/><strong>PDF</strong><span>{arabic ? 'تقرير منسق وجاهز للطباعة' : 'Formatted report, ready to print'}</span>{busy === 'pdf' ? <LoaderCircle size={18} className={tw("spin")}/> : <Download size={18}/>}</button>
      <button type="button" className={twElement("button", "export-format-card")} disabled={!!busy} onClick={() => run('csv')}><FileSpreadsheet size={26}/><strong>CSV</strong><span>{arabic ? 'بيانات قابلة للتحرير في الجداول' : 'Editable data for spreadsheets'}</span>{busy === 'csv' ? <LoaderCircle size={18} className={tw("spin")}/> : <Download size={18}/>}</button>
    </div>
    <p className={twElement("p", "export-privacy")}><ShieldCheck size={15}/>{arabic ? 'يتضمن التصدير السجلات المسموح لحسابك بعرضها فقط' : 'Includes only the records your account can currently view.'}</p>
    {error && <p className={twElement("p", "form-error")} role="alert">{error}</p>}
    <div className={twElement("div", "modal-footer")}><Button variant="outline" disabled={!!busy} onClick={onClose}>{arabic ? 'إلغاء' : 'Cancel'}</Button></div>
  </div>;
}
