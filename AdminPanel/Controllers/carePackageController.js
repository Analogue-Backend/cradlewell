const CarePackage = require('../../Models/CarePackageModel');
const { updateFileUpload } = require('../../middlewares/auth')

exports.getAllCarePackages = async (req, res) => {
    try {
        const packages = await CarePackage.find();
        res.render('carePackages/list', {
             packages, 
            
            success: req.flash('success'),
            error: req.flash('error')
            });
    } catch (err) {
        console.error(err);
        res.redirect('/admin/dashboard');
    }
};

// GET: Show add package form
exports.getAddCarePackage = (req, res) => {
    res.render('carePackages/form', {
         pkg: null ,
         
            success: req.flash('success'),
            error: req.flash('error')
        });
};

exports.saveCarePackage = async (req, res) => {
    const { id, name, price, originalPrice, duration,days, description,videoConsultationCount } = req.body;

    const features = Array.isArray(req.body.features)
        ? req.body.features
        : req.body.features
        ? [req.body.features]
        : [];

    const startTimes = req.body.startTimes;
    const timeSlots = [];

    try {
        // Time slot calculation
        if (startTimes && duration) {
            const durationMins = parseInt(duration) * 60;
            const startTimeList = Array.isArray(startTimes) ? startTimes : [startTimes];

            startTimeList.forEach((time) => {
                if (!time) return;

                const [h, m] = time.split(':').map(Number);
                const startMinutes = h * 60 + m;
                const endMinutes = startMinutes + durationMins;
                const endH = Math.floor(endMinutes / 60) % 24;
                const endM = endMinutes % 60;

                const format = (hh, mm) => {
                    const ampm = hh >= 12 ? 'PM' : 'AM';
                    const hour = hh % 12 || 12;
                    return `${hour}:${mm.toString().padStart(2, '0')}${ampm}`;
                };

                timeSlots.push(`${format(h, m)} - ${format(endH, endM)}`);
            });
        }

        let picPath = null;

        // If file is uploaded, handle it
        if (req.files && req.files.pic) {
            if (id) {
                const existing = await CarePackage.findById(id);
                picPath = await updateFileUpload(req.files.pic, "carePackages", existing?.pic);
            } else {
                picPath = await updateFileUpload(req.files.pic, "carePackages");
            }
        }

        const carePackageData = {
            name,
            price,
            originalPrice,
            duration,
            description,
            timeSlots,
            days,
            features,
            videoConsultationCount,
        };

        if (picPath) carePackageData.pic = picPath;

        if (id) {
            await CarePackage.findByIdAndUpdate(id, carePackageData);
            req.flash('success','CarePackage updated successfully');
        } else {
            await CarePackage.create(carePackageData);
            req.flash('success','CarePackage added successfully');
        }

        res.redirect('/admin/care-packages');
    } catch (err) {
        console.error('Error saving care package:', err);
        res.redirect('/admin/care-packages');
    }
};


// GET: Edit form
exports.getEditCarePackage = async (req, res) => {
    try {
        const pkg = await CarePackage.findById(req.params.id);
         if (!pkg) return res.redirect('/admin/care-packages');

    // Convert "10:00AM - 2:00PM"  →  "10:00"
      const parseTo24HrTime = (str) => {
            const [time, period] = str.match(/(\d{1,2}:\d{2})(AM|PM)/i).slice(1);
            let [hh, mm] = time.split(':').map(Number);
            if (period.toUpperCase() === 'PM' && hh !== 12) hh += 12;
            if (period.toUpperCase() === 'AM' && hh === 12) hh = 0;
            return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
        };

        pkg.startTimes = pkg.timeSlots.map(slot => {
            const [start, _] = slot.split(' - ');
            return parseTo24HrTime(start);
        }); res.render('carePackages/form', {
             pkg ,
             
            success: req.flash('success'),
            error: req.flash('error')
            });
    } catch (err) {
        console.error(err);
        res.redirect('/admin/care-packages');
    }
};

// GET: Delete package
exports.deleteCarePackage = async (req, res) => {
    try {
        await CarePackage.findByIdAndDelete(req.params.id);
        req.flash('success','CarePackage Deleted Successfully')
        res.redirect('/admin/care-packages');
    } catch (err) {
        console.error(err);
        res.redirect('/admin/care-packages');
    }
};

exports.toggleCarePackage = async (req, res) => {
  try {
    const packageId = req.params.packageId;
    const pkg = await CarePackage.findById(packageId);

    if (!pkg) {
      return res.status(404).json({ success: false, message: "Care Package not found" });
    }

    pkg.isEnabled = !pkg.isEnabled;
    await pkg.save();

    return res.status(200).json({
      success: true,
      message: `Care Package ${pkg.isEnabled ? "enabled" : "disabled"} successfully`,
    });
  } catch (err) {
    console.error("Toggle Care Package Error:", err);
    return res.status(500).json({
      success: false,
      message: "An error occurred while toggling the care package",
    });
  }
};
