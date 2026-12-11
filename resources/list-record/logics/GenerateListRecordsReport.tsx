'use client';

import { useMemo } from 'react';
import * as yup from 'yup';
import { useMutation } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from 'react-i18next';
import { Form } from '@/src/components/form/Form';
import { FormButton } from '@/src/components/form/Button';
import { FormTextInput } from '@/src/components/form/TextInput';
import { FormTextarea } from '@/src/components/form/Textarea';
import { FormSegmentedControl } from '@/src/components/form/SegmentedControl';
import { useValidatedFormState } from '@/src/utils/state';
import {
  downloadDashboardReportWorkbook,
  type DashboardReportContent,
  type DashboardReportRequest,
  type ReportFormat,
} from '@/src/app/admin/dashboard/_components/report';

const REPORT_FORMATS: ReportFormat[] = ['pdf', 'xlsx'];

export function useGenerateListRecordsReportLogicData({ content, author, onPrint, onSuccess }: {
  content: DashboardReportContent | null;
  author: string;
  onPrint: (request: DashboardReportRequest) => void;
  onSuccess: () => void;
}) {
  const { t, i18n } = useTranslation();

  const generateListRecordsReportSchema = useMemo(() => yup.object({
    title: yup.string().default(t('dashboard.report.defaultTitle')).trim().required(t('dashboard.report.validation.titleRequired')),
    notes: yup.string().default(''),
    format: yup.string().default('pdf'),
  }), [t]);

  const generateListRecordsReportValidatedFormState = useValidatedFormState(generateListRecordsReportSchema);

  const generateListRecordsReportMutation = useMutation({
    mutationFn: async () => {
      if (!content) return;

      const { title, notes, format } = generateListRecordsReportValidatedFormState.state;
      const request: DashboardReportRequest = { title: title.trim(), notes, generatedAt: new Date() };

      if (format === 'pdf') {
        onPrint(request);
        return;
      }

      const filename = await downloadDashboardReportWorkbook({ content, request, author, t, locale: i18n.language });
      notifications.show({ message: t('dashboard.report.notifications.downloaded', { filename }), color: 'green' });
    },
    onSuccess,
    onError: () => {
      notifications.show({
        title: t('common.notifications.errorTitle'),
        message: t('dashboard.report.notifications.error'),
        color: 'red',
      });
    },
  });

  function generateListRecordsReportReset() {
    generateListRecordsReportValidatedFormState.setState(generateListRecordsReportSchema.getDefault());
    generateListRecordsReportValidatedFormState.setErrors({});
  }

  return { generateListRecordsReportValidatedFormState, generateListRecordsReportMutation, generateListRecordsReportReset };
}

export function GenerateListRecordsReportLogicComponent({ logicData, onCancel }: { logicData: ReturnType<typeof useGenerateListRecordsReportLogicData>; onCancel: () => void }) {
  const { t } = useTranslation();

  const {
    generateListRecordsReportValidatedFormState: { field: reportField, validate: validateReport, state: reportState },
    generateListRecordsReportMutation: { mutate: generateListRecordsReportMutate, isPending: generateListRecordsReportIsPending },
  } = logicData;

  async function generateListRecordsReport() {
    if (!await validateReport()) return;

    generateListRecordsReportMutate();
  }

  return (
    <Form
      onSubmit={generateListRecordsReport}
      className="flex flex-col gap-4"
    >
      <div className="form-grid">
        <FormSegmentedControl
          {...reportField('format')}
          data={REPORT_FORMATS.map(format => ({ value: format, label: t(`dashboard.report.formats.${format}`) }))}
          fullWidth
          className="col-span-12"
        />

        <p className="col-span-12 text-sm text-gray-500 dark:text-gray-400">
          {t(`dashboard.report.formatDescriptions.${reportState.format}`)}
        </p>

        <FormTextInput
          label={t('dashboard.report.title')}
          placeholder={t('dashboard.report.titlePlaceholder')}
          {...reportField('title')}
          required
          className="col-span-12"
        />

        <FormTextarea
          label={t('dashboard.report.notes')}
          placeholder={t('dashboard.report.notesPlaceholder')}
          {...reportField('notes')}
          autosize
          minRows={3}
          className="col-span-12"
        />
      </div>

      <div className="flex justify-end gap-2">
        <FormButton
          variant="subtle"
          color="gray"
          onClick={onCancel}
          disabled={generateListRecordsReportIsPending}
        >
          {t('common.actions.cancel')}
        </FormButton>

        <FormButton
          type="submit"
          leftIcon={reportState.format === 'pdf' ? 'lucide:printer' : 'lucide:file-spreadsheet'}
          loading={generateListRecordsReportIsPending}
        >
          {t('dashboard.report.generate')}
        </FormButton>
      </div>
    </Form>
  );
}
