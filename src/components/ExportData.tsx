import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  errorCodes,
  isErrorWithCode,
  saveDocuments,
} from '@react-native-documents/picker';
import BlobUtil from 'react-native-blob-util';
import { generatePDF } from 'react-native-html-to-pdf';
import Pdf from 'react-native-pdf';
import Share from 'react-native-share';
import { useI18n } from '../i18n';
import {
  csvText,
  Report,
  reportHtml,
  reportSheets,
  selectReport,
  Sheet,
  workbookBase64,
} from '../reports';
import { useStore } from '../store';
import { colors, spacing, type } from '../theme';
import { dateKey } from '../utils';
import { HistoryCalendar } from './HistoryCalendar';
import { Text } from './Text';
import { Button } from './ui';

const mime = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  pdf: 'application/pdf',
};
type Format = keyof typeof mime;
const labels = {
  all: 'export.all',
  workouts: 'history.workouts',
  body: 'history.body',
  plan: 'plan.weekly',
} as const;
type Preview = { path: string; name: string; sheets: Sheet[] };

export function ExportData() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button title={t('export.title')} onPress={() => setOpen(true)} />
      {open && <ExportModal onClose={() => setOpen(false)} />}
    </>
  );
}

function ExportModal({ onClose }: { onClose: () => void }) {
  const { state } = useStore();
  const i18n = useI18n();
  const { t } = i18n;
  const [format, setFormat] = useState<Format>('xlsx');
  const [report, setReport] = useState<Report>('all');
  const [custom, setCustom] = useState(false);
  const [dates, setDates] = useState(() => ({
    from: Date.now(),
    to: Date.now(),
  }));
  const [editing, setEditing] = useState<'from' | 'to'>('from');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<Preview>();
  const range =
    custom && report !== 'plan'
      ? { from: dateKey(dates.from), to: dateKey(dates.to) }
      : undefined;
  const invalid = range && range.from > range.to;

  useEffect(() => {
    if (preview)
      return () => {
        BlobUtil.fs
          .unlink(preview.path)
          .catch(error => console.warn('Export cleanup failed', error));
      };
  }, [preview]);

  function back() {
    if (busy) return;
    if (preview) setPreview(undefined);
    else onClose();
  }

  function failure(error: unknown) {
    console.warn('Export failed', error);
    Alert.alert(t('export.error'));
  }

  async function prepare() {
    setBusy(true);
    try {
      const data = selectReport(state, report, range);
      if (!data.workouts.length && !data.weights.length && !data.plan.length) {
        Alert.alert(t('export.empty'));
        return;
      }
      const base = `GymTracker-${report}-${Date.now()}`;
      const name = `${base}.${format}`;
      if (format === 'pdf') {
        const { filePath } = await generatePDF({
          html: reportHtml(data, i18n),
          fileName: base,
          shouldPrintBackgrounds: true,
        });
        if (!filePath) throw new Error('Missing PDF file');
        setPreview({ path: filePath, name, sheets: [] });
      } else {
        const sheets = reportSheets(data, format === 'xlsx');
        const path = `${BlobUtil.fs.dirs.CacheDir}/${name}`;
        if (format === 'csv')
          await BlobUtil.fs.writeFile(path, csvText(sheets[0]), 'utf8');
        else
          await BlobUtil.fs.writeFile(path, workbookBase64(sheets), 'base64');
        setPreview({ path, name, sheets });
      }
    } catch (error) {
      failure(error);
    } finally {
      setBusy(false);
    }
  }

  async function send(file: Preview, share: boolean) {
    setBusy(true);
    const url = `file://${file.path}`;
    try {
      if (share) {
        await Share.open({ url, type: mime[format], failOnCancel: false });
      } else {
        const [result] = await saveDocuments({
          sourceUris: [url],
          mimeType: mime[format],
          fileName: file.name,
          copy: true,
        });
        if (result.error) throw new Error(result.error);
        Alert.alert(t('export.saved'));
      }
    } catch (error) {
      if (
        !isErrorWithCode(error) ||
        error.code !== errorCodes.OPERATION_CANCELED
      )
        failure(error);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal visible animationType="slide" onRequestClose={back}>
      <SafeAreaView style={styles.modal}>
        <View style={styles.row}>
          <Text style={[type.section, styles.flex]}>
            {t(preview ? 'export.preview' : 'export.title')}
          </Text>
          <Button
            title={t('common.close')}
            variant="ghost"
            onPress={back}
            disabled={busy}
          />
        </View>
        {preview ? (
          <>
            {format === 'pdf' ? (
              <Pdf
                style={styles.flex}
                source={{ uri: `file://${preview.path}` }}
                onError={failure}
              />
            ) : (
              <SheetPreview sheets={preview.sheets} />
            )}
            <View style={styles.row}>
              <Button
                title={t('common.save')}
                style={styles.flex}
                disabled={busy}
                onPress={() => send(preview, false)}
              />
              <Button
                title={t('export.share')}
                style={styles.flex}
                variant="secondary"
                disabled={busy}
                onPress={() => send(preview, true)}
              />
            </View>
          </>
        ) : (
          <>
            <ScrollView contentContainerStyle={styles.options}>
              <View style={styles.row}>
                {(['xlsx', 'csv', 'pdf'] as const).map(key => (
                  <Button
                    key={key}
                    style={styles.flex}
                    title={key === 'xlsx' ? 'Excel' : key.toUpperCase()}
                    variant={format === key ? 'primary' : 'secondary'}
                    selected={format === key}
                    disabled={busy}
                    onPress={() => {
                      setFormat(key);
                      if (key === 'csv' && report === 'all')
                        setReport('workouts');
                    }}
                  />
                ))}
              </View>
              <Text style={styles.hint}>{t(`export.${format}`)}</Text>
              {(['all', 'workouts', 'body', 'plan'] as const).map(key =>
                key === 'all' && format === 'csv' ? null : (
                  <Button
                    key={key}
                    title={t(labels[key])}
                    variant={report === key ? 'primary' : 'secondary'}
                    selected={report === key}
                    onPress={() => setReport(key)}
                    disabled={busy}
                  />
                ),
              )}
              {report !== 'plan' && (
                <>
                  <View style={styles.row}>
                    {[false, true].map(value => (
                      <Button
                        key={String(value)}
                        style={styles.flex}
                        title={t(value ? 'export.custom' : 'export.allTime')}
                        variant={custom === value ? 'primary' : 'secondary'}
                        selected={custom === value}
                        disabled={busy}
                        onPress={() => setCustom(value)}
                      />
                    ))}
                  </View>
                  {range && (
                    <>
                      {report === 'all' && (
                        <Text style={styles.hint}>{t('export.planNote')}</Text>
                      )}
                      <View style={styles.row}>
                        {(['from', 'to'] as const).map(key => (
                          <Button
                            key={key}
                            style={styles.flex}
                            title={`${t(`export.${key}`)}\n${range[key]}`}
                            selected={editing === key}
                            variant={editing === key ? 'primary' : 'secondary'}
                            disabled={busy}
                            onPress={() => setEditing(key)}
                          />
                        ))}
                      </View>
                      <HistoryCalendar
                        selected={dates[editing]}
                        marked={new Set([range.from, range.to])}
                        onSelect={ts => setDates({ ...dates, [editing]: ts })}
                      />
                      {invalid && (
                        <Text style={styles.error}>
                          {t('export.rangeError')}
                        </Text>
                      )}
                    </>
                  )}
                </>
              )}
            </ScrollView>
            <Button
              title={t('export.preview')}
              disabled={busy || invalid}
              onPress={prepare}
            />
          </>
        )}
        {busy && <ActivityIndicator color={colors.accent} />}
      </SafeAreaView>
    </Modal>
  );
}

function SheetPreview({ sheets }: { sheets: Sheet[] }) {
  const [sheet, setSheet] = useState(sheets[0]);
  const row = (values: (string | number)[], header = false) => (
    <View style={[styles.line, header && styles.head]}>
      {values.map((value, i) => (
        <Text key={sheet.columns[i]} style={styles.cell}>
          {value}
        </Text>
      ))}
    </View>
  );
  return (
    <>
      {sheets.length > 1 && (
        <View>
          <ScrollView horizontal contentContainerStyle={styles.row}>
            {sheets.map(s => (
              <Button
                key={s.name}
                title={s.name}
                selected={s === sheet}
                variant={s === sheet ? 'primary' : 'secondary'}
                onPress={() => setSheet(s)}
              />
            ))}
          </ScrollView>
        </View>
      )}
      <ScrollView horizontal style={styles.flex}>
        <FlatList
          key={sheet.name}
          data={sheet.rows}
          keyExtractor={(_, i) => String(i)}
          ListHeaderComponent={row(sheet.columns, true)}
          stickyHeaderIndices={[0]}
          renderItem={({ item }) => row(item)}
        />
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  modal: { flex: 1, backgroundColor: colors.bg, padding: spacing(4), gap: 12 },
  flex: { flex: 1 },
  options: { gap: 12, paddingBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  hint: { color: colors.muted, lineHeight: 21 },
  error: { color: colors.danger },
  line: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  head: { backgroundColor: colors.cardAlt },
  cell: { width: 152, padding: 10, color: colors.text },
});
