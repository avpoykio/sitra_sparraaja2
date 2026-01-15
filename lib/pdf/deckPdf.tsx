import React from 'react';
import {
  Document,
  Page,
  Text,
  View,
  StyleSheet,
  Font,
  renderToBuffer,
} from '@react-pdf/renderer';
import type { Deck, Slide } from '@/lib/schemas';
import type { SlideInputs } from '@/lib/supabase';
import { KEY_SLIDES_FOR_NARRATIVE } from '@/lib/constants';

// Register fonts (using system fonts for simplicity)
Font.register({
  family: 'Inter',
  fonts: [
    {
      src: 'https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2',
      fontWeight: 400,
    },
    {
      src: 'https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuI6fAZ9hiA.woff2',
      fontWeight: 600,
    },
    {
      src: 'https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuFuYAZ9hiA.woff2',
      fontWeight: 700,
    },
  ],
});

// Sitra-inspired color palette
const colors = {
  black: '#000000',
  white: '#FFFFFF',
  gray100: '#F7F7F7',
  gray300: '#D4D4D4',
  gray500: '#737373',
  gray700: '#404040',
  sage: '#E8F5E9',
  mint: '#C8E6C9',
};

// 16:9 aspect ratio (landscape)
const SLIDE_WIDTH = 842; // A4 landscape width in points
const SLIDE_HEIGHT = 595; // A4 landscape height in points

const styles = StyleSheet.create({
  page: {
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    backgroundColor: colors.white,
    padding: 48,
    fontFamily: 'Inter',
    display: 'flex',
    flexDirection: 'column',
  },
  // Title slide styles
  titlePage: {
    width: SLIDE_WIDTH,
    height: SLIDE_HEIGHT,
    backgroundColor: colors.black,
    padding: 64,
    fontFamily: 'Inter',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
  },
  titlePageTitle: {
    fontSize: 42,
    fontWeight: 700,
    color: colors.white,
    marginBottom: 24,
  },
  titlePageOneLiner: {
    fontSize: 20,
    fontWeight: 400,
    color: colors.gray300,
    marginBottom: 48,
    lineHeight: 1.5,
  },
  titlePageMeta: {
    fontSize: 14,
    fontWeight: 400,
    color: colors.gray500,
  },
  // Content slide styles
  slideHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
    borderBottomWidth: 1,
    borderBottomColor: colors.gray300,
    paddingBottom: 16,
  },
  slideNumber: {
    fontSize: 12,
    fontWeight: 600,
    color: colors.gray500,
    backgroundColor: colors.gray100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  slideTitle: {
    fontSize: 28,
    fontWeight: 700,
    color: colors.black,
    flex: 1,
    marginRight: 16,
  },
  slideContent: {
    flex: 1,
    display: 'flex',
    flexDirection: 'column',
  },
  coreSection: {
    marginBottom: 24,
  },
  coreSectionLabel: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  coreText: {
    fontSize: 18,
    fontWeight: 400,
    color: colors.black,
    lineHeight: 1.5,
  },
  bulletsSection: {
    marginBottom: 24,
  },
  bulletItem: {
    flexDirection: 'row',
    marginBottom: 8,
    paddingLeft: 8,
  },
  bulletDot: {
    fontSize: 14,
    color: colors.black,
    marginRight: 12,
    marginTop: 2,
  },
  bulletText: {
    fontSize: 14,
    fontWeight: 400,
    color: colors.gray700,
    lineHeight: 1.5,
    flex: 1,
  },
  metricSection: {
    backgroundColor: colors.gray100,
    padding: 16,
    borderRadius: 8,
    marginTop: 'auto',
  },
  metricLabel: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 8,
  },
  metricName: {
    fontSize: 16,
    fontWeight: 600,
    color: colors.black,
    marginBottom: 8,
  },
  metricDetails: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  metricItem: {
    marginRight: 24,
  },
  metricItemLabel: {
    fontSize: 9,
    fontWeight: 400,
    color: colors.gray500,
    marginBottom: 2,
  },
  metricItemValue: {
    fontSize: 12,
    fontWeight: 600,
    color: colors.gray700,
  },
  // Narrative section (user verbatim input for key slides)
  narrativeSection: {
    marginBottom: 16,
    backgroundColor: '#F0F9F0', // light sage
    padding: 12,
    borderLeftWidth: 4,
    borderLeftColor: colors.mint,
    borderRadius: 4,
  },
  narrativeLabel: {
    fontSize: 9,
    fontWeight: 600,
    color: colors.gray500,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  narrativeText: {
    fontSize: 11,
    fontWeight: 400,
    color: colors.gray700,
    lineHeight: 1.6,
    marginBottom: 4,
  },
  // Notes section (if present)
  notesSection: {
    marginTop: 16,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: colors.gray300,
  },
  notesLabel: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.gray500,
    marginBottom: 4,
  },
  notesText: {
    fontSize: 11,
    fontWeight: 400,
    color: colors.gray500,
    fontStyle: 'italic',
  },
  // Footer
  footer: {
    marginTop: 'auto',
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: colors.gray300,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  footerOrg: {
    fontSize: 10,
    fontWeight: 400,
    color: colors.gray500,
  },
  footerGate: {
    fontSize: 10,
    fontWeight: 600,
    color: colors.gray500,
    backgroundColor: colors.sage,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
});

// Title Slide Component
const TitleSlide = ({ deck }: { deck: Deck }) => (
  <Page size={[SLIDE_WIDTH, SLIDE_HEIGHT]} style={styles.titlePage}>
    <Text style={styles.titlePageTitle}>{deck.meta.title}</Text>
    <Text style={styles.titlePageOneLiner}>{deck.meta.one_liner}</Text>
    <View>
      <Text style={styles.titlePageMeta}>
        {deck.meta.organisation_name} • {deck.meta.target_group}
      </Text>
      <Text style={[styles.titlePageMeta, { marginTop: 8 }]}>
        {deck.gate_tag}
      </Text>
    </View>
  </Page>
);

// Format narrative text into paragraphs
const formatNarrativeText = (text: string): string[] => {
  const trimmed = text.trim();
  if (!trimmed) return [];

  const paragraphs = trimmed
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, ' ').trim())
    .filter((p) => p.length > 0);

  // If only one paragraph and it's very long, split at sentence boundaries
  if (paragraphs.length === 1 && paragraphs[0].length > 400) {
    // Avoid regex lookbehind for broad JS runtime compatibility
    const sentences =
      paragraphs[0].match(/[^.!?]+[.!?]+|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? [];
    const result: string[] = [];
    let current = '';
    for (const sentence of sentences) {
      if (current.length + sentence.length > 250 && current.length > 0) {
        result.push(current.trim());
        current = sentence;
      } else {
        current += (current ? ' ' : '') + sentence;
      }
    }
    if (current.trim()) {
      result.push(current.trim());
    }
    return result.length > 0 ? result : paragraphs;
  }

  return paragraphs;
};

// Content Slide Component
const ContentSlide = ({
  slide,
  deck,
  slideInputs,
}: {
  slide: Slide;
  deck: Deck;
  slideInputs?: SlideInputs;
}) => {
  // Check if this is a key slide for narrative
  const isKeySlide = KEY_SLIDES_FOR_NARRATIVE.includes(slide.index as typeof KEY_SLIDES_FOR_NARRATIVE[number]);
  const narrativeEntry = slideInputs?.[String(slide.index)];
  const narrativeParagraphs = isKeySlide && narrativeEntry?.text
    ? formatNarrativeText(narrativeEntry.text)
    : [];

  return (
  <Page size={[SLIDE_WIDTH, SLIDE_HEIGHT]} style={styles.page}>
    {/* Header */}
    <View style={styles.slideHeader}>
      <Text style={styles.slideTitle}>{slide.title}</Text>
      <Text style={styles.slideNumber}>{slide.index}/10</Text>
    </View>

    {/* Content */}
    <View style={styles.slideContent}>
      {/* Narrative (key slides only) */}
      {narrativeParagraphs.length > 0 && (
        <View style={styles.narrativeSection}>
          <Text style={styles.narrativeLabel}>Description</Text>
          {narrativeParagraphs.map((para, idx) => (
            <Text key={idx} style={styles.narrativeText}>{para}</Text>
          ))}
        </View>
      )}

      {/* Core sentence */}
      <View style={styles.coreSection}>
        <Text style={styles.coreSectionLabel}>Core</Text>
        <Text style={styles.coreText}>{slide.core}</Text>
      </View>

      {/* Bullets */}
      {slide.bullets.length > 0 && (
        <View style={styles.bulletsSection}>
          {slide.bullets.map((bullet, idx) => (
            <View key={idx} style={styles.bulletItem}>
              <Text style={styles.bulletDot}>•</Text>
              <Text style={styles.bulletText}>{bullet}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Metric */}
      <View style={styles.metricSection}>
        <Text style={styles.metricLabel}>Key Metric</Text>
        <Text style={styles.metricName}>{slide.metric.name}</Text>
        <View style={styles.metricDetails}>
          <View style={styles.metricItem}>
            <Text style={styles.metricItemLabel}>Baseline</Text>
            <Text style={styles.metricItemValue}>{slide.metric.baseline}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricItemLabel}>Target</Text>
            <Text style={styles.metricItemValue}>{slide.metric.target}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricItemLabel}>Time Horizon</Text>
            <Text style={styles.metricItemValue}>{slide.metric.time_horizon}</Text>
          </View>
          <View style={styles.metricItem}>
            <Text style={styles.metricItemLabel}>Confidence</Text>
            <Text style={styles.metricItemValue}>{slide.metric.confidence}</Text>
          </View>
        </View>
      </View>

      {/* Notes (if present) */}
      {slide.notes && (
        <View style={styles.notesSection}>
          <Text style={styles.notesLabel}>Notes</Text>
          <Text style={styles.notesText}>{slide.notes}</Text>
        </View>
      )}
    </View>

    {/* Footer */}
    <View style={styles.footer}>
      <Text style={styles.footerOrg}>{deck.meta.organisation_name}</Text>
      <Text style={styles.footerGate}>{deck.gate_tag}</Text>
    </View>
  </Page>
  );
};

// Main PDF Document
const DeckPdfDocument = ({
  deck,
  slideInputs,
}: {
  deck: Deck;
  slideInputs?: SlideInputs;
}) => (
  <Document
    title={deck.meta.title}
    author={deck.meta.organisation_name}
    subject={deck.meta.one_liner}
  >
    {/* Title slide */}
    <TitleSlide deck={deck} />

    {/* Content slides */}
    {deck.slides.map((slide) => (
      <ContentSlide key={slide.index} slide={slide} deck={deck} slideInputs={slideInputs} />
    ))}
  </Document>
);

/**
 * Generate PDF buffer from a Deck
 */
export const generateDeckPdf = async (
  deck: Deck,
  slideInputs?: SlideInputs
): Promise<Buffer> => {
  const buffer = await renderToBuffer(<DeckPdfDocument deck={deck} slideInputs={slideInputs} />);
  return Buffer.from(buffer);
};

export default DeckPdfDocument;
