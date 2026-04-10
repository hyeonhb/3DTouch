import React, {useEffect, useMemo, useRef, useState} from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  createSessionFolder,
  deleteSessionFile,
  listSessionFolders,
  listSessionFiles,
  saveSessionCsv,
  type SavedSessionFile,
} from './src/data/fileStore';
import {SessionCollector} from './src/data/sessionCollector';
import ForceTouchButton from './src/native/ForceTouchButton';
import type {NativeForceSample, SessionSummary} from './src/types/force';

function makeSessionId(): string {
  return `session_${Date.now()}`;
}

function formatNumber(value: number): string {
  return Number.isFinite(value) ? value.toFixed(3) : '0.000';
}

function App(): JSX.Element {
  const collectorRef = useRef(new SessionCollector());
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [stagedSession, setStagedSession] = useState<{
    sessionId: string;
    samples: NativeForceSample[];
    summary: SessionSummary;
  } | null>(null);
  const [currentForce, setCurrentForce] = useState(0);
  const [peakForce, setPeakForce] = useState(0);
  const [summary, setSummary] = useState<SessionSummary | null>(null);
  const [lastSavedPath, setLastSavedPath] = useState('');
  const [unsupportedMessage, setUnsupportedMessage] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [savedFiles, setSavedFiles] = useState<SavedSessionFile[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [newFolderName, setNewFolderName] = useState('');

  const currentSessionLabel = useMemo(
    () => activeSessionId ?? '세션 없음',
    [activeSessionId],
  );

  const refreshSavedFiles = async (folderName: string) => {
    if (!folderName) {
      setSavedFiles([]);
      return;
    }
    const files = await listSessionFiles(folderName);
    setSavedFiles(files);
  };

  const refreshFolders = async () => {
    const nextFolders = await listSessionFolders();
    setFolders(nextFolders);
    setSelectedFolder(prev => {
      if (prev && nextFolders.includes(prev)) {
        return prev;
      }
      return nextFolders[0] ?? '';
    });
  };

  useEffect(() => {
    refreshFolders().catch(() => {
      Alert.alert('불러오기 실패', '저장 파일 목록을 불러오지 못했습니다.');
    });
  }, []);

  useEffect(() => {
    refreshSavedFiles(selectedFolder).catch(() => {
      Alert.alert('불러오기 실패', '저장 파일 목록을 불러오지 못했습니다.');
    });
  }, [selectedFolder]);

  const onSample = (sample: NativeForceSample) => {
    if (!sample.supported || sample.eventType === 'unsupported') {
      setUnsupportedMessage(
        '이 기기는 3D Touch force 샘플을 지원하지 않습니다.',
      );
      return;
    }

    setCurrentForce(sample.force);
    setPeakForce(prev => Math.max(prev, sample.force));
    collectorRef.current.addSample(sample);
  };

  const startSession = () => {
    const sessionId = makeSessionId();
    collectorRef.current.startSession(sessionId);
    setActiveSessionId(sessionId);
    setStagedSession(null);
    setCurrentForce(0);
    setPeakForce(0);
    setSummary(null);
    setLastSavedPath('');
  };

  const stopSession = () => {
    if (!activeSessionId) {
      return;
    }
    const ended = collectorRef.current.endSession();
    if (!ended.sessionId) {
      return;
    }
    setStagedSession({
      sessionId: ended.sessionId,
      samples: ended.samples,
      summary: ended.summary,
    });
    setSummary(ended.summary);
    setActiveSessionId(null);
  };

  const saveStoppedSession = async () => {
    if (!stagedSession || isSaving) {
      return;
    }
    try {
      setIsSaving(true);
      const filePath = await saveSessionCsv({
        sessionId: stagedSession.sessionId,
        samples: stagedSession.samples,
        folderName: selectedFolder,
      });
      setSummary(stagedSession.summary);
      setLastSavedPath(filePath);
      setStagedSession(null);
      await refreshSavedFiles(selectedFolder);
    } catch (error) {
      Alert.alert('저장 실패', '세션 파일 저장 중 오류가 발생했습니다.');
    } finally {
      setIsSaving(false);
    }
  };

  const shareLastFile = async () => {
    if (!lastSavedPath) {
      return;
    }
    await Share.share({
      message: `세션 파일: ${lastSavedPath}`,
      url: `file://${lastSavedPath}`,
    });
  };

  const deleteFile = (path: string) => {
    Alert.alert('파일 삭제', '선택한 파일을 삭제할까요?', [
      {text: '취소', style: 'cancel'},
      {
        text: '삭제',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteSessionFile(path);
            if (lastSavedPath === path) {
              setLastSavedPath('');
            }
            await refreshSavedFiles(selectedFolder);
          } catch (error) {
            Alert.alert('삭제 실패', '파일 삭제 중 오류가 발생했습니다.');
          }
        },
      },
    ]);
  };

  const createFolder = async () => {
    try {
      const created = await createSessionFolder(newFolderName);
      setNewFolderName('');
      await refreshFolders();
      setSelectedFolder(created);
      await refreshSavedFiles(created);
    } catch (error) {
      Alert.alert('폴더 생성 실패', '유효한 폴더 이름을 입력해주세요.');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="light-content" />
      {activeSessionId ? (
        <View style={styles.measureScreen}>
          <View style={styles.measureCard}>
            <Text style={styles.title}>측정 중</Text>
            <Text style={styles.caption}>
              스크롤은 잠겨 있습니다. 측정 영역을 눌러주세요.
            </Text>

            <ForceTouchButton
              sessionId={activeSessionId}
              onSample={onSample}
              disabled={false}
            />

            <Text style={styles.metricText}>
              현재 force: {formatNumber(currentForce)}
            </Text>
            <Text style={styles.metricText}>
              최대 force: {formatNumber(peakForce)}
            </Text>
            {unsupportedMessage ? (
              <Text style={styles.warning}>{unsupportedMessage}</Text>
            ) : null}

            <TouchableOpacity style={styles.fullButton} onPress={stopSession}>
              <Text style={styles.buttonText}>입력 종료</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.container}
          keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>3D Touch 압력 데이터 수집</Text>
          <Text style={styles.caption}>iPhone 3D Touch 지원 기기 전용</Text>

          <View style={styles.card}>
            <Text style={styles.label}>세션 상태</Text>
            <Text style={styles.sessionText}>
              현재 세션: {currentSessionLabel}
            </Text>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>저장 폴더 선택</Text>
            <View style={styles.createRow}>
              <TextInput
                value={newFolderName}
                onChangeText={setNewFolderName}
                style={[styles.input, styles.createInput]}
                placeholder="예: subject_01"
                placeholderTextColor="#9ca3af"
                autoCapitalize="none"
              />
              <TouchableOpacity
                style={styles.createButton}
                onPress={createFolder}>
                <Text style={styles.buttonText}>폴더 생성</Text>
              </TouchableOpacity>
            </View>
            <Text style={styles.sessionText}>
              현재 저장 폴더: {selectedFolder || '선택된 폴더 없음'}
            </Text>
            <View style={styles.folderWrap}>
              {folders.map(folder => (
                <TouchableOpacity
                  key={folder}
                  style={[
                    styles.folderChip,
                    selectedFolder === folder
                      ? styles.folderChipSelected
                      : null,
                  ]}
                  onPress={() => setSelectedFolder(folder)}>
                  <Text style={styles.folderChipText}>{folder}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.row}>
            <TouchableOpacity
              style={[
                styles.button,
                activeSessionId ? styles.buttonDisabled : null,
              ]}
              disabled={Boolean(activeSessionId)}
              onPress={startSession}>
              <Text style={styles.buttonText}>세션 시작</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>세션 요약</Text>
            <Text style={styles.metricText}>
              샘플 수: {summary ? summary.sampleCount : 0}
            </Text>
            <Text style={styles.metricText}>
              평균 샘플 간격(ms):{' '}
              {summary ? formatNumber(summary.avgIntervalMs) : '0.000'}
            </Text>
            <Text style={styles.metricText}>
              Peak force: {summary ? formatNumber(summary.peakForce) : '0.000'}
            </Text>
            <Text style={styles.pathText}>
              저장 경로: {lastSavedPath || '아직 저장된 파일 없음'}
            </Text>
            <TouchableOpacity
              style={[
                styles.fullButton,
                !stagedSession || isSaving || !selectedFolder
                  ? styles.buttonDisabled
                  : null,
              ]}
              disabled={!stagedSession || isSaving || !selectedFolder}
              onPress={saveStoppedSession}>
              <Text style={styles.buttonText}>
                {isSaving ? '저장 중...' : '종료된 세션 파일 저장'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.fullButton,
                !lastSavedPath ? styles.buttonDisabled : null,
              ]}
              disabled={!lastSavedPath}
              onPress={shareLastFile}>
              <Text style={styles.buttonText}>마지막 파일 공유</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.label}>
              저장된 파일 목록 ({selectedFolder || '-'} / {savedFiles.length})
            </Text>
            {savedFiles.length === 0 ? (
              <Text style={styles.metricText}>저장된 CSV 파일이 없습니다.</Text>
            ) : (
              savedFiles.map(file => (
                <View key={file.path} style={styles.fileRow}>
                  <View style={styles.fileMeta}>
                    <Text style={styles.fileName}>{file.name}</Text>
                    <Text style={styles.fileDetail}>
                      {(file.size / 1024).toFixed(1)} KB
                    </Text>
                  </View>
                  <TouchableOpacity
                    style={styles.deleteButton}
                    onPress={() => deleteFile(file.path)}>
                    <Text style={styles.deleteButtonText}>삭제</Text>
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#0b1020',
  },
  container: {
    padding: 16,
  },
  measureScreen: {
    flex: 1,
    padding: 16,
    justifyContent: 'center',
  },
  measureCard: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 16,
    borderColor: '#1f2937',
    borderWidth: 1,
  },
  title: {
    color: '#f8fafc',
    fontSize: 24,
    fontWeight: '700',
  },
  caption: {
    color: '#94a3b8',
    fontSize: 13,
    marginBottom: 8,
  },
  card: {
    backgroundColor: '#111827',
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
    borderColor: '#1f2937',
    borderWidth: 1,
  },
  label: {
    color: '#cbd5e1',
    fontSize: 14,
    fontWeight: '600',
  },
  input: {
    height: 44,
    borderWidth: 1,
    borderColor: '#334155',
    borderRadius: 8,
    paddingHorizontal: 10,
    color: '#f8fafc',
  },
  sessionText: {
    color: '#e2e8f0',
    fontSize: 13,
  },
  metricText: {
    color: '#e2e8f0',
    fontSize: 14,
  },
  warning: {
    color: '#fca5a5',
    fontSize: 13,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  createRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  createButton: {
    width: 90,
    height: 44,
    borderRadius: 8,
    backgroundColor: '#0ea5e9',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  createInput: {
    flex: 1,
  },
  folderWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
  },
  folderChip: {
    paddingHorizontal: 10,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    borderColor: '#334155',
    justifyContent: 'center',
    marginRight: 8,
    marginBottom: 8,
  },
  folderChipSelected: {
    backgroundColor: '#1d4ed8',
    borderColor: '#1d4ed8',
  },
  folderChipText: {
    color: '#e2e8f0',
    fontSize: 12,
    fontWeight: '600',
  },
  button: {
    width: '48%',
    height: 44,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
  },
  fullButton: {
    width: '100%',
    height: 44,
    borderRadius: 10,
    backgroundColor: '#2563eb',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#eff6ff',
    fontWeight: '600',
  },
  pathText: {
    color: '#93c5fd',
    fontSize: 12,
  },
  fileRow: {
    marginTop: 8,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#0f172a',
    borderRadius: 8,
    padding: 10,
    borderWidth: 1,
    borderColor: '#1e293b',
  },
  fileMeta: {
    flex: 1,
    paddingRight: 10,
  },
  fileName: {
    color: '#e2e8f0',
    fontSize: 13,
    fontWeight: '500',
  },
  fileDetail: {
    color: '#94a3b8',
    fontSize: 12,
    marginTop: 2,
  },
  deleteButton: {
    height: 32,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#b91c1c',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#fee2e2',
    fontWeight: '600',
    fontSize: 12,
  },
});

export default App;
