import mongoose from "mongoose";

const normalizePhone = (value) => {
  if (typeof value !== "string") return value;

  return value.trim().replace(/[\s\-()]/g, "");
};

const isValidEgyptianPhone = (value) => {
  if (!value) return true;

  return /^01[0125]\d{8}$/.test(value);
};

const userSchema = new Schema(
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
        values: Object.values(gender_enum),
        message: "Invalid gender value.",
      },
      default: null,
    },

    password: {
      type: String,
      required: [true, "Password is required."],
    },

    role: {
      type: String,
      enum: {
        values: Object.values(accessRole_enum),
        message: "Invalid user role.",
      },
      default: accessRole_enum.user,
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

// ==================== Indexes ====================

// Each email must belong to one user.

userSchema.index({ email: 1 }, { unique: true });

// Useful for filtering users by role and account status.

userSchema.index({
  role: 1,
  isDeleted: 1,
});

const UserModel = mongoose.models.User || mongoose.model("User", userSchema);

export default UserModel;
