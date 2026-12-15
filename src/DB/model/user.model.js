import mongoose from "mongoose";
import { GenderEnum, RoleEnum } from "../../lib/enum/user.enum.js";

const normalizePhone = (value) => {
  if (typeof value !== "string") return value;

  return value.trim().replace(/[\s\-()]/g, "");
};

const isValidEgyptianPhone = (value) => {
  if (!value) return true;

  return /^01[0125]\d{8}$/.test(value);
};

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Name is required."],
      trim: true,
      minlength: [2, "Name must be at least 2 characters."],
      maxlength: [80, "Name cannot exceed 80 characters."],
    },

    email: {
      type: String,
      required: [true, "Email is required."],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: [254, "Email cannot exceed 254 characters."],
      match: [
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
        "Please provide a valid email address.",
      ],
    },

    phone: {
      type: String,
      trim: true,
      set: normalizePhone,
      validate: {
        validator: isValidEgyptianPhone,
        message:
          "Phone number must be a valid Egyptian mobile number (11 digits).",
      },
      default: null,
    },

    gender: {
      type: String,
      enum: {
        values: Object.values(GenderEnum),
        message: "Invalid gender value.",
      },
      default: null,
    },

    password: {
      type: String,
      required: [true, "Password is required."],
      select: false,
    },

    role: {
      type: String,
      enum: {
        values: Object.values(RoleEnum),
        message: "Invalid user role.",
      },
      default: RoleEnum.User,
      required: true,
    },

    isDeleted: {
      type: Boolean,
      default: false,
    },

    deletedAt: {
      type: Date,
      default: null,
    },

    isDisabled: {
      type: Boolean,
      default: false,
    },

    disabledAt: {
      type: Date,
      default: null,
    },

    tokenVersion: {
      type: Number,
      default: 0,
    },

    // Authentication Information

    emailVerifiedAt: {
      type: Date,
      default: null,
    },

    passwordChangedAt: {
      type: Date,
      default: null,
    },

    lastLoginAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    versionKey: false,
    strict: true,
  },
);

// Useful for filtering users by role and account status.

userSchema.index({
  role: 1,
  isDeleted: 1,
});

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;
