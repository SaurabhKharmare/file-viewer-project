from django.urls import path
from . import views

app_name = 'file_viewer'

urlpatterns = [
    path('', views.index, name='index'),
    path('check-file/', views.check_file, name='check_file'),
    path('download-file/', views.download_file, name='download_file'),
    path('get-files/', views.get_files, name='get_files'),
]