import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
	{
		street: { type: String, trim: true },
		locality: { type: String, trim: true },
		city: { type: String, trim: true },
		ward: { type: String, trim: true },
		district: { type: String, trim: true },
		state: { type: String, trim: true },
		pincode: { type: String, trim: true },
	},
	{ _id: false }
);

const userSchema = new mongoose.Schema(
	{
		username: {
			type: String,
			required: true,
		},
		email: {
			type: String,
			required: true,
			unique: [true, "Account with this email already exists"],
		},
		password: {
			type: String,
			required: true,
		},
		// optional phone and role for later extension
		phone: {
			type: String,
			trim: true,
			default: null,
		},
		role: {
			type: String,
			enum: ["citizen", "municipal_officer", "admin"],
			default: "citizen",
		},

		// address subdocument
		address: {
			type: addressSchema,
			default: {},
		},
	},
	{
		timestamps: true,
	}
);

const User = mongoose.model("User", userSchema);

export default User;
