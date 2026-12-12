import styled from 'styled-components';
import { classifyFile, extensionOf, type FileCategory } from './fileUtils';

const COLORS: Readonly<Record<FileCategory, string>> = {
  zip: '#F5A524',
  image: '#5BAE3C',
  pdf: '#E5412D',
  doc: '#2F6FD0',
  sheet: '#1E8E5A',
  text: '#6D6E71',
  video: '#8B5CF6',
  audio: '#D946A8',
  other: '#6D6E71',
};

const Tile = styled.span<{ $color: string }>`
  display: inline-grid;
  place-items: center;
  flex: none;
  width: 34px;
  height: 40px;
  border-radius: 7px;
  background: ${({ $color }) => $color};
  color: #fff;
  box-shadow: inset 0 -2px 0 rgba(0, 0, 0, 0.12);
`;

const Ext = styled.span<{ $long: boolean }>`
  direction: ltr;
  font-size: ${({ $long }) => ($long ? '8px' : '10px')};
  font-weight: 700;
  letter-spacing: 0.02em;
`;

const ImageGlyph = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
    <path d="M2.5 20l6.5-9 4.5 5.5 3-3.5 5 7z" />
    <circle cx="17" cy="6.5" r="2.3" />
  </svg>
);

const ZipGlyph = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="#fff" aria-hidden="true">
    <rect x="10.5" y="1.5" width="3" height="3" rx="0.6" />
    <rect x="10.5" y="6" width="3" height="3" rx="0.6" />
    <rect x="10.5" y="10.5" width="3" height="3" rx="0.6" />
    <rect x="9" y="15" width="6" height="7" rx="2" fill="none" stroke="#fff" strokeWidth="2" />
  </svg>
);

/** Coloured file-type tile (zip / image glyphs, otherwise the extension). */
export const FileTypeIcon = ({ file }: { file: Pick<File, 'name' | 'type'> }) => {
  const category = classifyFile(file);
  const ext = extensionOf(file.name).toUpperCase().slice(0, 4);
  return (
    <Tile $color={COLORS[category]} aria-hidden="true">
      {category === 'image' ? <ImageGlyph /> : category === 'zip' ? <ZipGlyph /> : <Ext $long={ext.length > 3}>{ext || '•••'}</Ext>}
    </Tile>
  );
};
