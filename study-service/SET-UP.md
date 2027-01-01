# Study material for signed-in students: how to set it up

You do this once. Use the Google account that owns your notes, on a computer. Nothing here costs money.

**How it works:** the notes stay private in your Google Drive. A student signs in on the website with Google. A small program in your own Google account looks up the student in your list, sends the note, and writes down who opened it and when.

## Part 1. The sheet and the program

1. Open <https://sheets.new>. Name the sheet **Study material**.
2. Choose **Extensions → Apps Script**. Delete what is in the window.
3. Open [`Code.gs`](Code.gs), copy all of it, paste it into the window, and press **Save** (the disk).
4. Go back to the sheet and reload the page. After a few seconds there is a new menu, **Study material**.
5. Choose **Study material → 1. Set up this sheet**. Google asks for permission. Because this is your own program, Google says that it is not verified: press **Advanced**, then **Go to … (unsafe)**, and allow it. Then choose **1. Set up this sheet** once more.
6. Five sheets appear: Students, Log, Summary, Subjects and Settings.

## Part 2. Your subjects

In the sheet **Subjects**, write one line for each subject:

| Subject | Link of the Drive folder | Classes that may read it |
|---|---|---|
| Non-chordates | the link of the folder | BSc Sem 1 |
| Practical | the link of the folder | BSc Sem 3, BSc Sem 5 |

- **The third column decides who sees the folder.** Write one class, or several with a comma between them. **All** means every approved student. **Empty means nobody.** A change counts at once.
- If one folder holds all semesters, write one line for each semester folder inside it, and not the big folder.
- Students choose their class from the classes in this column. Check it in **Students** before you approve, because the class decides what they see. In a new semester, change the class there.
- To get a link, right-click the folder in Google Drive, then **Share → Copy link**.
- Set **General access** of every folder to **Restricted**. With "Anyone with the link", students could go round the sign-in, and you would not see it.
- **Folders inside a folder are shown too.** Move everything out that students must not see.
- Google Docs, Slides, Sheets, PDF files and pictures can be read. Word and PowerPoint files are not shown: open them in Google Drive and choose **File → Save as Google Docs** or **Google Slides**.

## Part 3. The Google sign-in

1. Open <https://console.cloud.google.com/auth/clients>. Make a project if Google asks for one, and name it **Study material**.
2. If Google asks you to set up the sign-in first, press **Get started**. App name: **Study material of Dr. Pathik Kr Jana**. Support e-mail: your own. Audience: **External**. Contact: your own e-mail.
3. On the page **Clients**, press **Create client**. Type: **Web application**.
4. Under **Authorised JavaScript origins**, press **Add URI** and write exactly `https://pathikjana.github.io`
5. Press **Create**, and copy the **Client ID**. It ends with `.apps.googleusercontent.com`. You do not need the client secret. Never send that to anybody.
6. On the page **Audience**, press **Publish app**, so that all your students can sign in. Add no extra permissions (scopes).
7. Paste the Client ID into the sheet **Settings**, beside *Client ID*.
8. Choose **Study material → 2. Check the settings**. It tells you what is still missing.

## Part 4. Switch the program on

1. In the Apps Script window, press **Deploy → New deployment**. At the wheel, choose **Web app**.
2. Execute as: **Me**. Who has access: **Anyone**. ("Anyone" means that the website may ask the program. The program itself checks every student.)
3. Press **Deploy**, and copy the **Web app URL**. It ends with `/exec`.

## Part 5. Connect the website

Write both lines into `_data/study.yml`, or send them to Claude:

```
client_id: "…apps.googleusercontent.com"
service: "https://script.google.com/macros/s/…/exec"
```

Neither of them is a secret. The page **Study material** then appears in the menu.

## Every day

- **A new student** signs in and sends name, roll number and class. In **Students**, change *Waiting* to **Approved**. For a whole class: **Study material → Approve everybody who is waiting**. Look through the names first.
- **You know the addresses already?** Paste them into **Students** with the status **Approved**. These students enter at once.
- **Stop somebody:** choose **Blocked**. It works immediately.
- **Who reads what:** **Summary** shows each student and each note. **Log** shows every opening with the time.
- **New notes:** put them into the folder. They appear within ten minutes.
- **At the end of a year,** delete the old lines in Students and Log.

## What it cannot do

- It records that a note was opened, not that it was read.
- It cannot prevent a screenshot. Each page carries the student's e-mail address in pale letters, which makes sharing less likely.
- About 30 notes can be sent at the same moment. If a whole class starts together, some students wait a few seconds.
- Files above 30 MB are not shown.

**After a change of `Code.gs`:** Deploy → Manage deployments → pencil → Version: **New version** → Deploy. The address stays the same.
