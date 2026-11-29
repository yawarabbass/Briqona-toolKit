package com.getcapacitor.myapp;

import static org.junit.Assert.assertEquals;

import android.content.Context;
import android.webkit.MimeTypeMap;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import androidx.test.platform.app.InstrumentationRegistry;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * Instrumented tests that execute on an Android device.
 *
 * @see <a href="http://d.android.com/tools/testing">Testing documentation</a>
 */
@RunWith(AndroidJUnit4.class)
public class ExampleInstrumentedTest {

    @Test
    public void useAppContext() {
        Context appContext = InstrumentationRegistry.getInstrumentation().getTargetContext();
        assertEquals("com.briqona.toolkit", appContext.getPackageName());
    }

    @Test
    public void supportedExportNamesResolveToExpectedShareMimeTypes() {
        assertMimeType("report.pdf", "application/pdf");
        assertMimeType("diagram.png", "image/png");
        assertMimeType("photo.jpg", "image/jpeg");
        assertMimeType("photo.jpeg", "image/jpeg");
        assertMimeType("archive.zip", "application/zip");
        assertMimeType("notes.txt", "text/plain");
        assertMimeType("rows.csv", "text/csv");
        assertMimeType("settings.json", "application/json");
        assertMimeType("graphic.webp", "image/webp");
        assertMimeType("animation.gif", "image/gif");
        assertMimeType("page.html", "text/html");
    }

    private void assertMimeType(String fileName, String expectedMimeType) {
        String fileUrl = "file:///data/user/0/com.briqona.toolkit/cache/briqona-exports/" + fileName;
        String extension = MimeTypeMap.getFileExtensionFromUrl(fileUrl);
        assertEquals(expectedMimeType, MimeTypeMap.getSingleton().getMimeTypeFromExtension(extension));
    }
}
