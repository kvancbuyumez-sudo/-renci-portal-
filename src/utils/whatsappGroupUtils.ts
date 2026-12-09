/**
 * WhatsApp Group & Phone Number Utility Helpers
 * Supports Turkish phone formatting, bulk text parsing, WhatsApp Web links, and vCard (.vcf) generation.
 */

export interface GroupContact {
  id: string;
  name: string;
  phone: string;
  displayPhone: string;
  waPhone: string;
  source: 'student' | 'mother' | 'father' | 'parent' | 'manual';
  studentId?: string;
  studentName?: string;
  grade?: string;
}

/**
 * Clean and standardize phone number.
 * Returns digits-only for WhatsApp link (e.g. 905xxxxxxxxx).
 */
export function normalizePhoneForWhatsApp(phoneStr: string | undefined | null): string {
  if (!phoneStr) return '';
  const digits = phoneStr.replace(/\D/g, '');
  if (!digits) return '';

  // Already starts with 90 and length is 12
  if (digits.startsWith('90') && digits.length === 12) {
    return digits;
  }

  // Starts with 0 (e.g. 05321234567 -> 905321234567)
  if (digits.startsWith('0') && digits.length === 11) {
    return '90' + digits.substring(1);
  }

  // Starts with 5 (e.g. 5321234567 -> 905321234567)
  if (digits.startsWith('5') && digits.length === 10) {
    return '90' + digits;
  }

  // International phone without + (e.g. 44xxxxxxxxx or 90xxxxxxxxx)
  if (digits.length >= 10) {
    return digits;
  }

  return digits;
}

/**
 * Format phone for user display (e.g. 0532 123 45 67).
 */
export function formatDisplayPhone(phoneStr: string | undefined | null): string {
  if (!phoneStr) return '';
  const digits = phoneStr.replace(/\D/g, '');
  if (!digits) return phoneStr;

  let localDigits = digits;
  if (digits.startsWith('90') && digits.length === 12) {
    localDigits = '0' + digits.substring(2);
  } else if (!digits.startsWith('0') && digits.length === 10) {
    localDigits = '0' + digits;
  }

  if (localDigits.length === 11 && localDigits.startsWith('0')) {
    // 0XXX XXX XX XX
    return `${localDigits.slice(0, 4)} ${localDigits.slice(4, 7)} ${localDigits.slice(7, 9)} ${localDigits.slice(9, 11)}`;
  }

  return phoneStr;
}

/**
 * Validates if the phone number is reasonable (at least 10 digits).
 */
export function isValidPhoneNumber(phoneStr: string | undefined | null): boolean {
  if (!phoneStr) return false;
  const digits = phoneStr.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Parse bulk text (lines, comma-separated, mixed notes) into contacts.
 */
export function parseBulkPhoneText(text: string): Array<{ name: string; phone: string }> {
  if (!text || !text.trim()) return [];

  const results: Array<{ name: string; phone: string }> = [];
  const seenPhones = new Set<string>();

  // Split by newline or semicolon
  const lines = text.split(/[\r\n;]+/);

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Check if line contains commas and multiple numbers
    const parts = line.includes(',') ? line.split(',') : [line];

    for (const part of parts) {
      const trimmed = part.trim();
      if (!trimmed) continue;

      // Extract phone number regex: looks for sequence of digits possibly with spaces, dashes, dots, parens
      // e.g. +90 532 123 45 67 or 0542-123-4567 or 5551234567
      const phoneMatch = trimmed.match(/(?:\+?90[\s.-]?)?(?:0)?[\s.-]?[5][0-9]{2}[\s.-]?[0-9]{3}[\s.-]?[0-9]{2}[\s.-]?[0-9]{2}|(?:\+?[0-9]{10,14})/);

      if (phoneMatch) {
        const rawPhone = phoneMatch[0];
        const normalized = normalizePhoneForWhatsApp(rawPhone);

        if (normalized && !seenPhones.has(normalized)) {
          seenPhones.add(normalized);

          // Everything else in the line could be a name or note
          let potentialName = trimmed.replace(rawPhone, '').replace(/[-:—–()]/g, ' ').replace(/\s+/g, ' ').trim();
          if (!potentialName) {
            potentialName = `Kişi ${results.length + 1}`;
          }

          results.push({
            name: potentialName,
            phone: normalized
          });
        }
      } else {
        // Fallback: check if entire string is just digits
        const digits = trimmed.replace(/\D/g, '');
        if (digits.length >= 10 && digits.length <= 14) {
          const normalized = normalizePhoneForWhatsApp(digits);
          if (normalized && !seenPhones.has(normalized)) {
            seenPhones.add(normalized);
            results.push({
              name: `Kişi ${results.length + 1}`,
              phone: normalized
            });
          }
        }
      }
    }
  }

  return results;
}

/**
 * Generate standard vCard (.vcf) format for all contacts.
 * When imported into iOS, Android, macOS or Windows, it saves them all in Contacts with the group prefix.
 */
export function generateVCardString(contacts: GroupContact[], groupName: string): string {
  const cleanGroupName = (groupName || 'Müzik Grubu').trim();

  let vcf = '';
  contacts.forEach((contact) => {
    const prefix = cleanGroupName ? `[${cleanGroupName}] ` : '';
    const fullName = `${prefix}${contact.name.trim()}`;
    const displayPhone = formatDisplayPhone(contact.phone);
    const waPhone = `+${contact.waPhone}`;

    vcf += 'BEGIN:VCARD\r\n';
    vcf += 'VERSION:3.0\r\n';
    vcf += `FN:${fullName}\r\n`;
    vcf += `N:;${fullName};;;\r\n`;
    vcf += `TEL;TYPE=CELL,VOICE:${waPhone}\r\n`;
    if (contact.studentName && contact.grade) {
      vcf += `NOTE:${contact.studentName} - Sınıf: ${contact.grade}\r\n`;
    }
    vcf += `CATEGORIES:${cleanGroupName},WhatsApp\r\n`;
    vcf += 'END:VCARD\r\n';
  });

  return vcf;
}

/**
 * Trigger download of the .vcf file.
 */
export function downloadVCardFile(contacts: GroupContact[], groupName: string): void {
  const vcfContent = generateVCardString(contacts, groupName);
  const blob = new Blob([vcfContent], { type: 'text/vcard;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const cleanName = (groupName || 'WhatsApp_Grubu')
    .replace(/[^a-zA-Z0-9çğıöşüÇĞİÖŞÜ_-]/g, '_')
    .slice(0, 40);

  const link = document.createElement('a');
  link.href = url;
  link.download = `${cleanName}_Rehber.vcf`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
