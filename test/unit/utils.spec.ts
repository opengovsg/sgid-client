import { createPrivateKey, generateKeyPairSync } from 'crypto'

import {
  convertPkcs1ToPkcs8,
  isNonEmptyString,
  isSgidUserinfoObject,
  isStringifiedArrayOrObject,
  safeJsonParse,
} from '../../src/util'

describe('util functions', () => {
  const exampleArray = ['a', 'b', 'c']
  const exampleStringifiedArray = JSON.stringify(exampleArray)
  const corruptedStringifiedArray = '["a", ]]]]'
  const exampleObject = { a: 'b' }
  const exampleStringifiedObject = JSON.stringify(exampleObject)
  const exampleString = 'hello world'

  describe('isStringifiedArrayOrObject', () => {
    it('should correctly identify stringified objects (both arrays and objects)', () => {
      expect(isStringifiedArrayOrObject(exampleStringifiedArray)).toBe(true)
      expect(isStringifiedArrayOrObject(corruptedStringifiedArray)).toBe(true)
      expect(isStringifiedArrayOrObject(exampleStringifiedObject)).toBe(true)
    })
    it('should correctly reject strings that are not stringified arrays', () => {
      expect(isStringifiedArrayOrObject(exampleString)).toBe(false)
    })
  })

  describe('safeJsonParse', () => {
    it('should correctly parse valid JSON strings', () => {
      expect(JSON.stringify(safeJsonParse(exampleStringifiedArray))).toBe(
        JSON.stringify(exampleArray),
      )
      expect(JSON.stringify(safeJsonParse(exampleStringifiedObject))).toBe(
        JSON.stringify(exampleObject),
      )
    })
    it('should return the original string if the input string is not a valid JSON string', () => {
      expect(safeJsonParse(corruptedStringifiedArray)).toBe(
        corruptedStringifiedArray,
      )
      expect(safeJsonParse(exampleString)).toBe(exampleString)
    })
  })

  describe('convertPkcs1ToPkcs8', () => {
    it('should convert a PKCS1 RSA private key to PKCS8 and keep the same key', () => {
      const { privateKey } = generateKeyPairSync('rsa', {
        modulusLength: 2048,
        publicKeyEncoding: { type: 'spki', format: 'pem' },
        privateKeyEncoding: { type: 'pkcs1', format: 'pem' },
      })
      expect(privateKey).toContain('BEGIN RSA PRIVATE KEY')

      const pkcs8 = convertPkcs1ToPkcs8(privateKey)
      expect(pkcs8).toContain('BEGIN PRIVATE KEY')
      expect(pkcs8).not.toContain('BEGIN RSA PRIVATE KEY')

      const before = createPrivateKey(privateKey).export({ format: 'jwk' })
      const after = createPrivateKey(pkcs8).export({ format: 'jwk' })
      expect(after.n).toBe(before.n)
      expect(after.d).toBe(before.d)
    })

    it('should throw when the input is not a valid key', () => {
      expect(() => convertPkcs1ToPkcs8('not a key')).toThrow()
    })
  })

  describe('isNonEmptyString', () => {
    it('should accept a non empty string', () => {
      expect(isNonEmptyString('hello')).toBe(true)
    })
    it('should reject an empty string and non string values', () => {
      expect(isNonEmptyString('')).toBe(false)
      expect(isNonEmptyString(5)).toBe(false)
      expect(isNonEmptyString(undefined)).toBe(false)
      expect(isNonEmptyString(null)).toBe(false)
    })
  })

  describe('isSgidUserinfoObject', () => {
    it('should accept an object whose values are all strings', () => {
      expect(isSgidUserinfoObject({ name: 'a', nric: 'b' })).toBe(true)
      expect(isSgidUserinfoObject({})).toBe(true)
    })
    it('should reject non objects, arrays and objects with non string values', () => {
      expect(isSgidUserinfoObject(null)).toBe(false)
      expect(isSgidUserinfoObject('string')).toBe(false)
      expect(isSgidUserinfoObject(['a'])).toBe(false)
      expect(isSgidUserinfoObject({ a: 1 })).toBe(false)
    })
  })
})
