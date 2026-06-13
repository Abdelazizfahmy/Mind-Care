'use server'

import { and, desc, eq, sql } from 'drizzle-orm'

import {
  doctors,
  medicalReports,
  NewMedicalReport,
  NewPersonalityProfile,
  NewUserProfile,
  personalityProfiles,
  userProfiles
} from './schema'
import { withOptionalRLS, withRLS } from './with-rls'
import { db } from '.'

/**
 * Get user profile by user ID
 */
export async function getUserProfile(userId: string) {
  return withOptionalRLS(userId, async tx => {
    const [profile] = await tx
      .select()
      .from(userProfiles)
      .where(eq(userProfiles.userId, userId))
      .limit(1)

    return profile || null
  })
}

/**
 * Upsert user profile
 */
export async function upsertUserProfile(profile: NewUserProfile) {
  return withRLS(profile.userId, async tx => {
    const [upserted] = await tx
      .insert(userProfiles)
      .values(profile)
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          ageGroup: profile.ageGroup,
          gender: profile.gender,
          country: profile.country,
          city: profile.city,
          demographicGroup: profile.demographicGroup,
          onboarded: profile.onboarded,
          interests: profile.interests,
          focusAreas: profile.focusAreas,
          hobbies: profile.hobbies,
          locationPermission: profile.locationPermission,
          latitude: profile.latitude,
          longitude: profile.longitude,
          
          // Detailed Intake & Clinical History Columns
          hasPreviousDiagnosis: profile.hasPreviousDiagnosis,
          previousDiagnoses: profile.previousDiagnoses,
          currentTherapy: profile.currentTherapy,
          relationshipStatus: profile.relationshipStatus,
          primaryStressors: profile.primaryStressors,
          sleepHabits: profile.sleepHabits,
          dietaryPreferences: profile.dietaryPreferences,
          language: profile.language,
          
          updatedAt: new Date()
        }
      })
      .returning()

    return upserted
  })
}

/**
 * Get user personality profile by user ID
 */
export async function getPersonalityProfile(userId: string) {
  return withOptionalRLS(userId, async tx => {
    const [profile] = await tx
      .select()
      .from(personalityProfiles)
      .where(eq(personalityProfiles.userId, userId))
      .limit(1)

    return profile || null
  })
}

/**
 * Upsert personality profile
 */
export async function upsertPersonalityProfile(profile: NewPersonalityProfile) {
  return withRLS(profile.userId, async tx => {
    const [upserted] = await tx
      .insert(personalityProfiles)
      .values(profile)
      .onConflictDoUpdate({
        target: personalityProfiles.userId,
        set: {
          strengths: profile.strengths,
          weaknesses: profile.weaknesses,
          secretPowers: profile.secretPowers,
          notes: profile.notes,
          updatedAt: new Date()
        }
      })
      .returning()

    return upserted
  })
}

/**
 * Get nearest doctors based on coordinates
 */
export async function getNearestDoctors({
  latitude,
  longitude,
  city,
  country,
  limit = 5
}: {
  latitude?: number | null
  longitude?: number | null
  city?: string | null
  country?: string | null
  limit?: number
}) {
  return db.transaction(async tx => {
    // Seed doctors if none exist in the database yet
    const existing = await tx.select({ id: doctors.id }).from(doctors).limit(1)
    if (existing.length === 0) {
      await seedDoctors(tx)
    }

    if (latitude != null && longitude != null) {
      // Calculate distance using Euclidean approximation (1 degree is roughly 111 km)
      const distanceSql = sql<number>`sqrt(pow(${doctors.latitude} - ${latitude}, 2) + pow(${doctors.longitude} - ${longitude}, 2)) * 111`
      
      return tx
        .select({
          id: doctors.id,
          name: doctors.name,
          specialty: doctors.specialty,
          clinicName: doctors.clinicName,
          city: doctors.city,
          country: doctors.country,
          address: doctors.address,
          latitude: doctors.latitude,
          longitude: doctors.longitude,
          contactNumber: doctors.contactNumber,
          distance: distanceSql
        })
        .from(doctors)
        .orderBy(distanceSql)
        .limit(limit)
    }

    // Fallback: search by city & country
    const conditions = []
    if (country) {
      conditions.push(eq(doctors.country, country))
    }
    if (city) {
      conditions.push(eq(doctors.city, city))
    }

    const query = tx.select().from(doctors)
    if (conditions.length > 0) {
      query.where(and(...conditions))
    }

    const results = await query.limit(limit)
    return results.map(doc => ({
      ...doc,
      distance: null as number | null
    }))
  })
}

/**
 * Seed doctors table helper
 */
async function seedDoctors(tx: any) {
  const seedData = [
    {
      name: 'Dr. Nasser Loza',
      specialty: 'Psychiatrist & Mental Health Consultant',
      clinicName: 'The Behman Consultations',
      city: 'Cairo',
      country: 'Egypt',
      address: '12 Maadi Road 10, Maadi, Cairo',
      latitude: 29.9602,
      longitude: 31.2569,
      contactNumber: '+20 2 2358 1234'
    },
    {
      name: 'Dr. Mona Youssry',
      specialty: 'Child & Adolescent Psychiatrist',
      clinicName: 'Lighthouse Counseling Center',
      city: 'Cairo',
      country: 'Egypt',
      address: 'Plot 15, Sector 1, Fifth Settlement, New Cairo',
      latitude: 30.0074,
      longitude: 31.4913,
      contactNumber: '+20 102 345 6789'
    },
    {
      name: 'Maadi Psychology Center',
      specialty: 'Psychology & Therapy Clinic',
      clinicName: 'Maadi Psychology Center',
      city: 'Cairo',
      country: 'Egypt',
      address: '21 Road 83, Maadi, Cairo',
      latitude: 29.9575,
      longitude: 31.2612,
      contactNumber: '+20 2 2359 2222'
    },
    {
      name: 'Dr. Ahmed Okasha',
      specialty: 'Neuropsychiatrist & Mental Health Consultant',
      clinicName: 'Okasha Center for Psychiatry',
      city: 'Cairo',
      country: 'Egypt',
      address: '3 Shawarby Street, Downtown Cairo',
      latitude: 30.0488,
      longitude: 31.2397,
      contactNumber: '+20 2 2392 4844'
    },
    {
      name: 'Dr. Heba Kotb',
      specialty: 'Relationships & Family Counselor',
      clinicName: 'Family & Marriage Counseling Clinic',
      city: 'Giza',
      country: 'Egypt',
      address: '45 Battal Ahmed Abdel Aziz St, Mohandessin, Giza',
      latitude: 30.0535,
      longitude: 31.2014,
      contactNumber: '+20 2 3761 1111'
    },
    {
      name: 'German Neuroscience Center',
      specialty: 'Neurology, Psychiatry & Psychology',
      clinicName: 'GNC Dubai Healthcare City',
      city: 'Dubai',
      country: 'United Arab Emirates',
      address: 'Building 64, Al Razi Building, Dubai Healthcare City',
      latitude: 25.2285,
      longitude: 55.3218,
      contactNumber: '+971 4 4298 578'
    },
    {
      name: 'Dr. Walid Al-Zahrani',
      specialty: 'Clinical Psychologist',
      clinicName: 'Self-Growth Counseling Center',
      city: 'Riyadh',
      country: 'Saudi Arabia',
      address: 'Takhassusi Street, Al Rahmaniyah, Riyadh',
      latitude: 24.7112,
      longitude: 46.6578,
      contactNumber: '+966 11 480 8888'
    },
    {
      name: 'Camali Clinic',
      specialty: 'Child, Adolescent & Adult Mental Health',
      clinicName: 'Camali Clinic Dubai',
      city: 'Dubai',
      country: 'United Arab Emirates',
      address: 'Block A, Al Razi Building 64, Dubai Healthcare City',
      latitude: 25.2281,
      longitude: 55.3222,
      contactNumber: '+971 4 276 6064'
    },
    {
      name: 'Riyadh Psychiatric Hospital',
      specialty: 'Public Psychiatric Care & Consultations',
      clinicName: 'Al-Amal Mental Health Complex',
      city: 'Riyadh',
      country: 'Saudi Arabia',
      address: 'Al-Hائر Road, Riyadh',
      latitude: 24.5833,
      longitude: 46.7167,
      contactNumber: '+966 11 495 1222'
    }
  ]

  await tx.insert(doctors).values(seedData)
}

/**
 * Update or insert user profile avatar URL
 */
export async function updateUserAvatar(userId: string, avatarUrl: string) {
  return withRLS(userId, async tx => {
    const [upserted] = await tx
      .insert(userProfiles)
      .values({
        userId,
        avatarUrl,
        onboarded: false
      })
      .onConflictDoUpdate({
        target: userProfiles.userId,
        set: {
          avatarUrl,
          updatedAt: new Date()
        }
      })
      .returning()

    return upserted || null
  })
}

/**
 * Retrieve medical reports for a specific user (filtering out soft-deleted ones)
 */
export async function getMedicalReports(userId: string) {
  return withOptionalRLS(userId, async tx => {
    return tx
      .select()
      .from(medicalReports)
      .where(and(eq(medicalReports.userId, userId), eq(medicalReports.isDeleted, false)))
      .orderBy(desc(medicalReports.createdAt))
  })
}

/**
 * Save new uploaded medical report or scan metadata
 */
export async function saveMedicalReport(userId: string, report: NewMedicalReport) {
  return withRLS(userId, async tx => {
    const [saved] = await tx
      .insert(medicalReports)
      .values({
        ...report,
        userId
      })
      .returning()
    return saved
  })
}

/**
 * Delete specific medical report record under user ownership (soft-delete)
 */
export async function deleteMedicalReport(userId: string, reportId: string) {
  return withRLS(userId, async tx => {
    const [deleted] = await tx
      .update(medicalReports)
      .set({ isDeleted: true, updatedAt: new Date() })
      .where(and(eq(medicalReports.id, reportId), eq(medicalReports.userId, userId)))
      .returning()
    return deleted || null
  })
}

/**
 * Cache AI jargon translation explanation on the report
 */
export async function updateMedicalReportAnalysis(userId: string, reportId: string, analysisResult: string) {
  return withRLS(userId, async tx => {
    const [updated] = await tx
      .update(medicalReports)
      .set({
        analysisResult,
        updatedAt: new Date()
      })
      .where(and(eq(medicalReports.id, reportId), eq(medicalReports.userId, userId)))
      .returning()
    return updated || null
  })
}

/**
 * Update user language preference in their profile
 */
export async function updateUserLanguage(userId: string, language: string) {
  return withRLS(userId, async tx => {
    const [updated] = await tx
      .update(userProfiles)
      .set({
        language,
        updatedAt: new Date()
      })
      .where(eq(userProfiles.userId, userId))
      .returning()
    return updated || null
  })
}
