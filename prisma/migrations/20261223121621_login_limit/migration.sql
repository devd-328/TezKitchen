-- CreateTable
CREATE TABLE "LoginLimit" (
    "email" TEXT NOT NULL,
    "attempts" INTEGER NOT NULL,
    "windowStart" TIMESTAMPTZ(3) NOT NULL,

    CONSTRAINT "LoginLimit_pkey" PRIMARY KEY ("email")
);
