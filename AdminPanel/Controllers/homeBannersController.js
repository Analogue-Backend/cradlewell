const { handleFileUpload, deleteFile } = require("../../middlewares/auth");
const HomeBanners = require("../../Models/HomeBanners")

exports.getAllHomeBanners = async (req, res) => {
    try {
        const banners = await HomeBanners.find().sort({ createdAt: -1 });
        res.render('homeBanners', {
            banners: banners,
            success: req.flash('success'),
            error: req.flash('error')
        });
    } catch (err) {
        console.log(err);
        res.redirect('/admin/homeBanners');
    }
};

exports.addHomeBanner = async (req, res) => {
    try {
        const file = req.files ? req.files.bannerImg : null;
        if (!file) {
            req.flash('error', 'Please select banner image');
            return res.redirect('/admin/homeBanners');
        }

        const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
        if (!allowedTypes.includes(file.mimetype)) {
            req.flash("error", "Invalid file type. Only JPG and PNG images are allowed.");
            return res.redirect("/admin/homeBanners");
        }
        const bannerPath = await handleFileUpload(file, "homeBanners");
        const banner = new HomeBanners({
            bannerImg: bannerPath,
        });
        await banner.save();
        req.flash('success', 'Banner added successfully');
        res.redirect('/admin/homeBanners');
    } catch (error) {
        console.log(error);
        req.flash("error", "Error adding category");
        res.redirect('/admin/homeBanners');
    }
};
exports.updateHomeBanner = async (req, res) => {
  try {
    const { id } = req.params; 
    const file = req.files ? req.files.bannerImg : null;
    const banner = await HomeBanners.findById(id);
    if (!banner) {
      req.flash("error", "Banner not found");
      return res.redirect("/admin/homeBanners");
    }
    if (file) {
      const allowedTypes = ["image/jpeg", "image/png", "image/jpg"];
      if (!allowedTypes.includes(file.mimetype)) {
        req.flash("error", "Invalid file type. Only JPG and PNG are allowed.");
        return res.redirect("/admin/homeBanners");
      }
      const bannerPath = await handleFileUpload(file, "homeBanners");
      banner.bannerImg = bannerPath;
    }
    if (req.body.isActive !== undefined) {
      banner.isActive = req.body.isActive === "true"; 
    }
    await banner.save();
    req.flash("success", "Banner updated successfully");
    res.redirect("/admin/homeBanners");
  } catch (error) {
    console.error(error);
    req.flash("error", "Error updating banner");
    res.redirect("/admin/homeBanners");
  }
};


exports.deleteHomeBanners = async (req, res) => {
    try {
        const { bannerId } = req.params;
        console.log(bannerId)
        const banner = await HomeBanners.findByIdAndDelete(bannerId);
        if (!banner) {
            req.flash('error', 'Banner not found');
            return res.redirect('/admin/homeBanners');
        }
        if (banner.bannerImg) {
            await deleteFile(banner.bannerImg)
        }
        await HomeBanners.findByIdAndDelete(bannerId);
        req.flash("success", "HomeBanner deleted Successfully")
        res.redirect('/admin/homeBanners');
    } catch (err) {
        console.log(err);
        req.flash("error", "Error deleting category");
        res.redirect('/admin/homeBanners');
    }
};
