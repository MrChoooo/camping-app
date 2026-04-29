import { NextResponse } from "next/server";
import * as admin from "firebase-admin";

// 서버가 시작될 때 Firebase Admin SDK를 초기화합니다.
// 이미 초기화된 경우 중복 실행되지 않도록 확인합니다.
if (!admin.apps.length) {
  try {
    admin.initializeApp({
      credential: admin.credential.cert({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
        clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
        // 환경변수에서 줄바꿈(\n) 문자를 올바르게 처리합니다.
        privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n"),
      }),
    });
  } catch (error) {
    console.error("Firebase Admin initialization error:", error);
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { uid: string } }
) {
  try {
    const { uid } = params;
    
    // 파이어베이스 Admin SDK를 사용하여 '인증 센터(Authentication)'에서 유저 계정을 영구 삭제합니다.
    await admin.auth().deleteUser(uid);
    
    return NextResponse.json({ success: true, message: "계정이 성공적으로 삭제되었습니다." });
  } catch (error: any) {
    console.error("Error deleting user from Auth:", error);
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}
