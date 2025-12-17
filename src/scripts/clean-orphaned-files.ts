import mongoose from 'mongoose';
import FileModel from '../models/file';
import FilePermissionModel from '../models/filepermission';
import AuditLogModel from '../models/auditlog';
import dotenv from 'dotenv';

dotenv.config();

const fixOrCleanFiles = async () => {
  try {
    // Connect to MongoDB
    const dbUri = process.env.DATABASE_URI || process.env.MONGODB_URI || '';
    if (!dbUri) {
      throw new Error('DATABASE_URI not found in environment variables');
    }
    await mongoose.connect(dbUri);
    console.log('Connected to MongoDB');

    // Get all files
    const files = await FileModel.find({});
    console.log(`Found ${files.length} files in database`);

    let fixedCount = 0;
    let deletedCount = 0;

    for (const file of files) {
      const storagePath = file.storagePath;
      
      // If storage path is a URL, try to fix it
      if (storagePath.startsWith('http://') || storagePath.startsWith('https://')) {
        try {
          const url = new URL(storagePath);
          const key = url.pathname.startsWith('/') ? url.pathname.substring(1) : url.pathname;
          
          // Update the file with the correct key
          await FileModel.findByIdAndUpdate(file._id, { storagePath: key });
          console.log(`✅ Fixed: ${file.filename} - Updated storage path from URL to key: ${key}`);
          fixedCount++;
        } catch (error) {
          console.error(`❌ Could not fix ${file.filename}:`, error);
          // Delete orphaned file
          await FilePermissionModel.deleteMany({ fileId: file._id });
          await AuditLogModel.deleteMany({ fileId: file._id });
          await FileModel.findByIdAndDelete(file._id);
          console.log(`🗑️  Deleted orphaned file: ${file.filename}`);
          deletedCount++;
        }
      } else {
        console.log(`✓ File OK: ${file.filename} - Key: ${storagePath}`);
      }
    }

    console.log('\n📊 Summary:');
    console.log(`✅ Fixed: ${fixedCount} files`);
    console.log(`🗑️  Deleted: ${deletedCount} files`);
    console.log(`✓ OK: ${files.length - fixedCount - deletedCount} files`);
    
    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error('Error processing files:', error);
    process.exit(1);
  }
};

fixOrCleanFiles();
