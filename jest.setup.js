jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest'),
);

// The native SQLite module doesn't exist under Jest. Every open() gets a fresh
// in-memory database backed by a real SQLite engine.
jest.mock('@op-engineering/op-sqlite', () => ({
  open: () => require('./test-utils/nodeSqlite').openMemoryDb(),
}));

jest.mock('@react-native-documents/picker', () => ({
  saveDocuments: jest.fn().mockResolvedValue([{ error: null }]),
  isErrorWithCode: jest.fn(),
}));
jest.mock('react-native-blob-util', () => ({
  fs: {
    dirs: { CacheDir: '/cache' },
    writeFile: jest.fn().mockResolvedValue(undefined),
    unlink: jest.fn().mockResolvedValue(undefined),
  },
}));
jest.mock('react-native-html-to-pdf', () => ({
  generatePDF: jest.fn().mockResolvedValue({ filePath: '/cache/report.pdf' }),
}));
jest.mock('react-native-pdf', () => 'Pdf');
jest.mock('react-native-share', () => ({ open: jest.fn() }));

require('react-native').NativeModules.WorkoutTimer = {
  sync: jest.fn(),
  supportsPictureInPicture: true,
  canDrawOverlays: jest.fn().mockResolvedValue(false),
  openOverlaySettings: jest.fn(),
};
