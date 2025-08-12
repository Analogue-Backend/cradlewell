const ReviewTag = require('../../Models/reviewTag');

exports.renderReviewTagsPage = async (req, res) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = 10; // Number of tags per page
    const skip = (page - 1) * limit;

    const tags = await ReviewTag.find()
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    const count = await ReviewTag.countDocuments();
    const pages = Math.ceil(count / limit);

    res.render('reviewTags', {
      tags: {
        docs: tags,
        page,
        pages,
        total: count,
        hasNextPage: page < pages,
        hasPrevPage: page > 1,
        nextPage: page + 1,
        prevPage: page - 1
      },
      success: req.flash('success'),
      error: req.flash('error')
    });
  } catch (error) {
    console.error('Error loading review tags:', error);
    req.flash('error', 'Failed to load review tags. Please try again.');
    res.redirect('/admin/review-tags');
  }
};

exports.addTag = async (req, res) => {
  try {
    const { name } = req.body;
    
    if (!name || name.trim() === '') {
      req.flash('error', 'Tag name cannot be empty');
      return res.redirect('/admin/review-tags');
    }

    // Check for existing tag
    const existingTag = await ReviewTag.findOne({ name });
    if (existingTag) {
      req.flash('error', `Tag name already exists`);
      return res.redirect('/admin/review-tags');
    }

    await ReviewTag.create({ name });
    req.flash('success', `Tag  added successfully`);
    res.redirect('/admin/review-tags');

  } catch (error) {
    console.error('Error adding tag:', error);
    req.flash('error', 'Failed to add tag. Please try again.');
    res.redirect('/admin/review-tags');
  }
};

exports.editTag = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!name || name.trim() === '') {
      req.flash('error', 'Tag name cannot be empty');
      return res.redirect('/admin/review-tags');
    }

    // Check if another tag with the same name exists
    const duplicateTag = await ReviewTag.findOne({ 
      name, 
      _id: { $ne: id } // Exclude current tag from check
    });

    if (duplicateTag) {
      req.flash('error', `Tag ${name} already exists`);
      return res.redirect('/admin/review-tags');
    }

    const updatedTag = await ReviewTag.findByIdAndUpdate(
      id, 
      { name },
      { new: true }
    );

    if (!updatedTag) {
      req.flash('error', 'Tag not found');
      return res.redirect('/admin/review-tags');
    }

    req.flash('success', `Tag updated to ${name} successfully`);
    res.redirect('/admin/review-tags');

  } catch (error) {
    console.error('Error updating tag:', error);
    req.flash('error', 'Failed to update tag. Please try again.');
    res.redirect('/admin/review-tags');
  }
};

exports.deleteTag = async (req, res) => {
  try {
    const { id } = req.params;
    const deletedTag = await ReviewTag.findByIdAndDelete(id);

    if (!deletedTag) {
      req.flash('error', 'Tag not found');
      return res.redirect('/admin/review-tags');
    }

    req.flash('success', `Tag ${deletedTag.name} deleted successfully`);
    res.redirect('/admin/review-tags');

  } catch (error) {
    console.error('Error deleting tag:', error);
    req.flash('error', 'Failed to delete tag. Please try again.');
    res.redirect('/admin/review-tags');
  }
};