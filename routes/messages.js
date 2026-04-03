var express = require("express");
var router = express.Router();
let { checkLogin } = require('../utils/authHandler')
let messageModel = require('../schemas/messages');
let { uploadImage } = require('../utils/upload');

// GET /:userID - Get all messages between current user and specific userID
router.get("/:userID", checkLogin, async function (req, res, next) {
    try {
        let currentUserId = req.user._id;
        let targetUserId = req.params.userID;
        
        // Get all messages where:
        // (from: currentUser AND to: targetUser) OR (from: targetUser AND to: currentUser)
        let messages = await messageModel
            .find({
                $or: [
                    { from: currentUserId, to: targetUserId },
                    { from: targetUserId, to: currentUserId }
                ],
                isDeleted: false
            })
            .populate('from', 'username email fullName avatarUrl')
            .populate('to', 'username email fullName avatarUrl')
            .sort({ createdAt: 1 });

        if (messages.length > 0) {
            res.send({
                success: true,
                data: messages
            });
        }
        else {
            res.send({
                success: true,
                message: "No messages found",
                data: []
            });
        }
    } catch (error) {
        res.status(400).send({ 
            success: false,
            message: error.message 
        });
    }
});

// POST / - Send a message
router.post("/", checkLogin, uploadImage.single('file'), async function (req, res, next) {
    try {
        let currentUserId = req.user._id;
        let toUserId = req.body.to;

        if (!toUserId) {
            return res.status(400).send({
                success: false,
                message: "to userID is required"
            });
        }

        let messageContent = {};

        // Check if file was uploaded
        if (req.file) {
            messageContent.type = "file";
            messageContent.text = req.file.path;
        } else if (req.body.text) {
            messageContent.type = "text";
            messageContent.text = req.body.text;
        } else {
            return res.status(400).send({
                success: false,
                message: "Message content (file or text) is required"
            });
        }

        let newMessage = new messageModel({
            from: currentUserId,
            to: toUserId,
            messageContent: messageContent
        });

        await newMessage.save();

        let populatedMessage = await messageModel
            .findById(newMessage._id)
            .populate('from', 'username email fullName avatarUrl')
            .populate('to', 'username email fullName avatarUrl');

        res.send({
            success: true,
            message: "Message sent successfully",
            data: populatedMessage
        });
    } catch (error) {
        res.status(400).send({
            success: false,
            message: error.message
        });
    }
});

// GET / - Get latest message from each conversation
router.get("/", checkLogin, async function (req, res, next) {
    try {
        let currentUserId = req.user._id;

        // Get all conversations (distinct users)
        let messages = await messageModel
            .find({
                $or: [
                    { from: currentUserId },
                    { to: currentUserId }
                ],
                isDeleted: false
            })
            .populate('from', 'username email fullName avatarUrl')
            .populate('to', 'username email fullName avatarUrl')
            .sort({ createdAt: -1 });

        // Group by conversation partner and get latest message
        let conversations = new Map();
        
        for (let msg of messages) {
            let partnerId = msg.from._id.toString() === currentUserId.toString()
                ? msg.to._id
                : msg.from._id;
            
            let partnerIdStr = partnerId.toString();
            
            // Keep only the first (latest) message for each partner
            if (!conversations.has(partnerIdStr)) {
                conversations.set(partnerIdStr, msg);
            }
        }

        let result = Array.from(conversations.values());

        res.send({
            success: true,
            message: "Latest messages from each conversation",
            data: result
        });
    } catch (error) {
        res.status(400).send({
            success: false,
            message: error.message
        });
    }
});

module.exports = router;
