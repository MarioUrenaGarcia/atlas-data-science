---
id: pruebas-f-parciales
titulo: Pruebas F parciales
titulo_en: Partial F tests
alias:
  - prueba F de modelos anidados
  - prueba de razón de sumas de cuadrados extra
  - F parcial
modulo: 8
submodulo: '8.2'
orden: 8
nivel: intermedio
prerrequisitos:
  - prueba-f-global
relaciones:
  - tipo: generaliza
    id: prueba-f-global
etiquetas:
  - modelos anidados
  - suma de cuadrados extra
  - distribución F
  - selección de variables
  - regresión múltiple
resumen: >
  Prueba si un grupo de variables aporta algo a un modelo que ya contiene otras, comparando la suma residual
  del modelo reducido con la del completo. Bajo la hipótesis nula el estadístico sigue una distribución F.
formula: 'F = \frac{(\text{SSE}_r - \text{SSE}_c)/q}{\text{SSE}_c/(n - p_c)} \sim F_{q,\,n-p_c}'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: prueba-f
    prueba: parcial
    valores:
      b1: 1
      b2: 0
      b3: 0
      n: 30
      ruido: 1.5
    casos:
      - nombre: 'Variables sin aporte'
        descripcion: 'Si x₂ y x₃ no tienen efecto, la F parcial sigue la curva F con 2 y 26 grados de libertad, aunque x₁ sí importe.'
        valores: {b1: 1, b2: 0, b3: 0, n: 30, ruido: 1.5}
      - nombre: 'Las dos aportan'
        descripcion: 'Con efecto 0.5 en x₂ y en x₃, la prueba rechaza en cerca de la mitad de las muestras.'
        valores: {b1: 1, b2: 0.5, b3: 0.5, n: 30, ruido: 1.5}
      - nombre: 'Solo una aporta'
        descripcion: 'Con efecto 0.6 en x₂ y ninguno en x₃, la prueba conjunta rechaza a menudo: basta con que una del grupo aporte.'
        valores: {b1: 1, b2: 0.6, b3: 0, n: 30, ruido: 1.5}
referencias:
  - clave: james-isl
    capitulo: '3.2'
  - clave: montgomery-doe
publicado: true
---

## Intuición

Una escuela ya explica las calificaciones de sus alumnos con las horas de estudio. Alguien propone agregar dos variables de hábitos: horas de sueño y tiempo frente a pantallas. La pregunta no es si esas dos variables se relacionan con las calificaciones por sí solas, sino si agregan algo una vez que las horas de estudio ya están en el modelo.

La **prueba F parcial** compara dos modelos anidados: el reducido, con solo las horas de estudio, y el completo, con las tres variables. El completo siempre deja una suma residual igual o menor, porque tiene más perillas. Lo que importa es cuánto menor: la reducción por cada variable agregada se compara con la varianza del ruido. Si las variables nuevas no aportan, la reducción es del tamaño del azar y el cociente ronda 1.

La prueba global es el caso en que el modelo reducido solo tiene la ordenada. La prueba t de un coeficiente es el caso en que se agrega una sola variable.

## Definición

:::definicion[Prueba F parcial]
Sean un modelo completo con $p_c$ coeficientes y un modelo reducido, anidado en él, que elimina $q$ de ellos. Para probar $H_0$: los $q$ coeficientes eliminados valen cero,
$$
F = \frac{(\text{SSE}_r - \text{SSE}_c)/q}{\text{SSE}_c/(n - p_c)}.
$$
Con errores normales independientes de varianza constante, bajo $H_0$ se tiene $F \sim F_{q,\,n-p_c}$, y se rechaza si $F$ supera el cuantil $1 - \alpha$.
:::

donde $\text{SSE}_r$ y $\text{SSE}_c$ son las sumas residuales del modelo reducido y del completo, $q$ el número de coeficientes que se prueban, $n$ el número de observaciones y $F_{q,\,n-p_c}$ la distribución F de Snedecor.

El numerador $\text{SSE}_r - \text{SSE}_c$ es la **suma de cuadrados extra** que explican las variables agregadas.

## Cómo usar la visualización

Cada muestra simulada se ajusta dos veces: con $x_1$ sola y con $x_1$, $x_2$ y $x_3$. El punto naranja es la F parcial de la última muestra y el histograma azul la de todas; la curva es la distribución F con 2 y $n - 4$ grados de libertad, y la zona roja la región de rechazo al 5 %. El panel cuenta las muestras que rechazan. La vista abre con 100 muestras.

Sube el efecto de $x_1$ y observa que la prueba parcial no cambia. Carga el caso en que solo una aporta. Aumenta el número de observaciones.

## Ejemplo

Con 40 alumnos, el modelo con solo las horas de estudio deja $\text{SSE}_r = 900$; con sueño y pantallas, $\text{SSE}_c = 780$.

1. Coeficientes del completo: $p_c = 4$; variables probadas: $q = 2$.
2. Suma de cuadrados extra: $900 - 780 = 120$; por variable, $120/2 = 60$.
3. Cuadrado medio residual: $780/(40 - 4) \approx 21.67$.
4. $F = 60/21.67 \approx 2.77$ con 2 y 36 grados de libertad.
5. El valor crítico al 5 % es cercano a 3.26, así que no se rechaza: con estos datos no hay evidencia de que los hábitos agreguen información a las horas de estudio. El valor p es cercano a 0.076.

:::figura[Las dos aportan: con efecto 0.5 en x₂ y en x₃, 52 de las 100 muestras iniciales rechazan que no agreguen nada.]{componente="RegressionPlayground"}
```yaml
modo: prueba-f
prueba: parcial
valores:
  b1: 1
  b2: 0.5
  b3: 0.5
  n: 30
  ruido: 1.5
```
:::

## Propiedades

- **No depende del efecto de las variables que se conservan:** pregunta por el aporte adicional, dado lo que ya está en el modelo.
- **Generaliza:** con $q = p - 1$ y el modelo reducido solo con ordenada es la prueba global; con $q = 1$ es $t^2$.
- **Una prueba conjunta:** puede rechazar aunque ninguna de las $q$ pruebas t individuales lo haga, y al revés.
- **Requiere modelos anidados:** para comparar modelos no anidados se usan criterios como AIC o BIC.
- **Base de la selección por pasos:** agregar o quitar variables con pruebas F parciales.

:::figura[Más observaciones: con 100 y efecto 0.3 en x₂ y en x₃, 64 de las 100 muestras iniciales rechazan.]{componente="RegressionPlayground"}
```yaml
modo: prueba-f
prueba: parcial
valores:
  b1: 1
  b2: 0.3
  b3: 0.3
  n: 100
  ruido: 1.5
```
:::

## Errores comunes

- **Probar variables por separado en vez de en conjunto.** Si las variables están correlacionadas, cada t puede salir no significativa y el grupo sí.
- **Comparar modelos que no están anidados.** La distribución F solo vale si uno es un caso particular del otro.
- **Usar las sumas de distintas muestras.** Los dos modelos deben ajustarse con exactamente las mismas observaciones.
- **Leer un rechazo como que todas las variables del grupo aportan.** Basta con que una lo haga.

:::figura[Solo una aporta: con efecto 0.6 en x₂ y ninguno en x₃, 48 de las 100 muestras iniciales rechazan la hipótesis conjunta.]{componente="RegressionPlayground"}
```yaml
modo: prueba-f
prueba: parcial
valores:
  b1: 1
  b2: 0.6
  b3: 0
  n: 30
  ruido: 1.5
```
:::

## Conexiones

Generaliza la [[prueba-f-global]] a cualquier par de modelos anidados de la [[regresion-lineal-multiple-en-forma-matricial|regresión múltiple]], con la [[distribucion-f-de-snedecor]] como referencia.

## Formulario

:::formula[Estadístico F parcial]
$$
F = \frac{(\text{SSE}_r - \text{SSE}_c)/q}{\text{SSE}_c/(n - p_c)}
$$

- $\text{SSE}_r$, $\text{SSE}_c$: sumas residuales del modelo reducido y del completo; $q$: coeficientes probados; $n$: observaciones; $p_c$: coeficientes del modelo completo.
:::

:::formula[Distribución bajo la hipótesis nula]
$$
F \sim F_{q,\,n-p_c}
$$

- $F_{q,\,n-p_c}$: distribución F con $q$ y $n - p_c$ grados de libertad.
:::

:::formula[Caso de un coeficiente]
$$
q = 1 \;\Rightarrow\; F = t_j^2
$$

- $t_j$: estadístico t del coeficiente en el modelo completo.
:::
