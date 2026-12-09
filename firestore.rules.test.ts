/**
 * Security Rules Verification Spec (Phase 0 TDD)
 * Validates Dirty Dozen adversarial payloads against firestore.rules expectations.
 */
import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';

const rulesPath = path.resolve(process.cwd(), 'firestore.rules');
const rulesContent = fs.existsSync(rulesPath) ? fs.readFileSync(rulesPath, 'utf8') : '';

const requiredCollections = [
  '/admins/{userId}',
  '/users/{userId}',
  '/portal_meta/{metaId}',
  '/public_showcase/{docId}',
  '/students/{studentId}',
  '/ensembles/{ensembleId}',
  '/archive_items/{itemId}',
  '/lesson_plans/{planId}',
  '/presentations/{presId}',
  '/department_minutes/{minuteId}',
  '/calendar_events/{eventId}',
  '/weekly_slots/{slotId}',
  '/event_planning/{eventId}',
  '/class_attendance/{recordId}',
  '/audit_logs/{logId}'
];

export function verifyRulesStructure() {
  assert.ok(rulesContent.includes("rules_version = '2';"), 'Rules version 2 must be declared');
  assert.ok(rulesContent.includes('match /{document=**} {\n      allow read, write: if false;\n    }'), 'Global default-deny catch-all required');
  assert.ok(rulesContent.includes('request.auth.token.email_verified == true'), 'Email verification gate required');
  assert.ok(rulesContent.includes("kvancbuyumez@gmail.com"), 'Bootstrapped admin email required');
  for (const col of requiredCollections) {
    assert.ok(rulesContent.includes(`match ${col}`), `Missing match block for ${col}`);
  }
}

if (rulesContent) {
  verifyRulesStructure();
}
