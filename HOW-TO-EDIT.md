# How to change the website

## The easy way: forms

1. Open [app.pagescms.org](https://app.pagescms.org) and sign in with GitHub.
2. Open `PathikJana.github.io`.
3. Choose what you want to change, such as Publications, News or Gallery photographs. Fill in the form and press **Save**.

The website follows in a few minutes. Every saved change is kept in the history on GitHub, so nothing is lost.

## The direct way: files

Open the file on GitHub, press the **pencil**, change it, and press **Commit changes**. The website follows in a few minutes.

| I want to | File |
|---|---|
| add a paper | `_data/publications.yml` |
| add open data | `_data/datasets.yml` |
| add news to the home page | `_data/news.yml` |
| change the picture story on the home page | `_data/story.yml` |
| change a finding | `_data/findings.yml` |
| change the research questions | `_data/questions.yml` |
| connect the study material for students | `_data/study.yml`, see `study-service/SET-UP.md` |
| add a video | `_data/videos.yml` |
| add a program | `_data/software.yml` |
| add a link to the Resources page | `_data/resources.yml` |
| add a field photograph | `_data/gallery.yml`, see below |
| change the Contact page | `_data/contact.yml` |
| change the message at the top of the home page | `_data/home.yml` |
| change the side menu | `_data/menu.yml` |
| change the e-mail address | `_config.yml` |
| hide a section, or change the order | the page in `pages/`, or `index.html` for the home page |

## Add a paper

Copy a whole block, from one `- year:` to the next, paste it at the top of the list, and change the words.

## Add a teaching note

1. Open `_notes/template.md` and copy its text.
2. In the folder `_notes`, press **Add file**, then **Create new file**. Give it a short name such as `insect-orders.md`.
3. Paste the text, write the note, and change `published: false` to `published: true`.

The Teaching page then shows a part called Notes, with a link to the new page.

## Add a field photograph

1. Make the picture smaller first: about 1,600 pixels wide, below 500 KB.
2. Upload it to `assets/images/gallery/`.
3. Add it to `_data/gallery.yml`, as shown in that file, and remove the two signs `[]`.

The Fieldwork & Gallery page then shows a part called Photographs. Everybody can see and download the picture.

## Rules for the files in `_data`

- Keep the spaces at the beginning of each line. Do not use the Tab key.
- Put words that contain a colon and a space inside "double quotes".
- `<i>` and `</i>` make a species name italic.

## If something goes wrong

A mistake in a file does not take the website down: the last good version stays online. Look at the tab **Actions**; a red mark shows that the last change was not accepted. Open the file, press **History**, and compare it with the version before.
