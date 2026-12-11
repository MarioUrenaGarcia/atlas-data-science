---
id: regresion-hacia-la-media
titulo: Regresión hacia la media
titulo_en: Regression toward the mean
alias:
  - regresión a la media
  - reversión a la media
modulo: 8
submodulo: '8.1'
orden: 9
nivel: basico
prerrequisitos:
  - interpretacion-de-coeficientes
relaciones:
  - tipo: relacionado
    id: correlacion-no-implica-causalidad
etiquetas:
  - correlación
  - medición repetida
  - selección por valores extremos
  - falacia
  - regresión lineal
resumen: >
  Cuando dos mediciones no están perfectamente correlacionadas, quienes fueron extremos en la primera suelen
  quedar más cerca del promedio en la segunda, sin que nada haya cambiado en ellos.
formula: '\frac{\hat{y} - \bar{y}}{s_y} = r\,\frac{x - \bar{x}}{s_x}, \qquad |r| < 1'
visualizacion:
  componente: RegressionPlayground
  parametros:
    modo: regresion-a-la-media
    nombres:
      x: primer examen (puntos)
      y: segundo examen (puntos)
    valores:
      r: 0.6
      corte: 1.5
    casos:
      - nombre: 'Exámenes con correlación 0.6'
        descripcion: 'El grupo con al menos 85 puntos en el primer examen promedia menos en el segundo, aunque nadie cambió.'
        valores: {r: 0.6, corte: 1.5}
      - nombre: 'Medición confiable'
        descripcion: 'Con correlación 0.95 la recta casi coincide con la diagonal y la regresión es mínima.'
        valores: {r: 0.95, corte: 1.5}
      - nombre: 'Sin relación'
        descripcion: 'Con correlación 0 la recta es horizontal: el segundo examen del grupo más alto promedia cerca de 70, la media de todos.'
        valores: {r: 0, corte: 1.5}
referencias:
  - clave: james-isl
  - clave: degroot
publicado: true
---

## Intuición

Una escuela da un premio a los alumnos con las mejores calificaciones en un primer examen. En un segundo examen, del mismo nivel, esos alumnos vuelven a salir por encima del promedio, pero menos que antes. Alguien podría concluir que el premio los hizo confiarse. No hace falta esa explicación.

La calificación de un examen mezcla lo que el alumno sabe con la suerte del día: las preguntas que le tocaron, el sueño, los nervios. Quien sacó la calificación más alta probablemente sabe mucho y además tuvo un buen día. En el segundo examen conserva lo que sabe, pero su suerte vuelve a ser promedio. Por eso su calificación baja hacia la media. Con los peores pasa lo contrario: suben.

Este fenómeno, la **regresión hacia la media**, aparece siempre que se seleccionan casos por un valor extremo y se vuelve a medir con una correlación menor que 1. Es lo que da nombre a la regresión: Galton observó que los hijos de padres muy altos son altos, pero menos que sus padres.

## Definición

:::definicion[Regresión hacia la media]
Si dos mediciones $X$ y $Y$ tienen la misma media $\mu$, la misma desviación $\sigma$ y correlación $r$ con $|r| < 1$, la recta de regresión de $Y$ sobre $X$ es
$$
\mathbb{E}[Y \mid X = x] - \mu = r\,(x - \mu),
$$
de modo que la respuesta esperada queda más cerca de la media que $x$: $|\mathbb{E}[Y \mid X = x] - \mu| = |r|\,|x - \mu| < |x - \mu|$. En general, en unidades estandarizadas, $\hat{z}_y = r\, z_x$.
:::

donde $\mu$ es la media común, $\sigma$ la desviación común, $r$ la correlación, $z_x = (x - \bar{x})/s_x$ y $\hat{z}_y = (\hat{y} - \bar{y})/s_y$ las puntuaciones estandarizadas.

La diagonal $y = x$, "la segunda medición igual a la primera", tiene pendiente 1; la recta de regresión tiene pendiente $r$, más plana. Los promedios se acercan a la media aunque la dispersión total de la segunda medición sea igual a la de la primera.

## Cómo usar la visualización

Cada punto es un alumno, con su primer examen en el eje horizontal y el segundo en el vertical. La diagonal punteada es "el segundo examen igual al primero"; la recta verde es la de regresión, con pendiente $r$. Los alumnos a la derecha del corte forman el grupo más alto del primer examen, en naranja. El círculo hueco marca su promedio en el primer examen y el punto verde, su promedio en el segundo: la línea que los une muestra la caída hacia la media. La reproducción agrega alumnos; el botón agrega 100.

Agrega alumnos y observa que el punto verde queda cerca de la recta, no de la diagonal. Baja la correlación y mira cuánto cae el grupo. Mueve el corte hacia la derecha.

## Ejemplo

Dos exámenes con media 70 puntos, desviación 10 y correlación $r = 0.6$.

1. Un alumno con 90 en el primero, 2 desviaciones arriba, tiene un valor esperado en el segundo de $70 + 0.6 \cdot 20 = 82$.
2. Uno con 50 en el primero espera $70 + 0.6 \cdot (-20) = 58$: sube hacia la media.
3. El grupo con al menos 85 puntos en el primero, 1.5 desviaciones arriba, promedia cerca de 89.4 en él; en el segundo, cerca de $70 + 0.6 \cdot 19.4 \approx 81.6$.
4. A la vez, quienes sacaron más de 85 en el segundo examen promediaron menos en el primero: la regresión ocurre en las dos direcciones.
5. Si la correlación fuera 0.9, el grupo esperaría $70 + 0.9 \cdot 19.4 \approx 87.5$: con mediciones más confiables, la regresión es menor.

:::figura[Correlación de 0.9, como en el paso 5: los 12 alumnos con al menos 85 puntos promedian 89.5 en el primer examen y 86.7 en el segundo, cerca de los 87.5 que predice la recta.]{componente="RegressionPlayground"}
```yaml
modo: regresion-a-la-media
nombres:
  x: primer examen (puntos)
  y: segundo examen (puntos)
valores:
  r: 0.9
  corte: 1.5
```
:::

## Propiedades

- **Proporcional a $1 - r$:** el acercamiento a la media es una fracción $1 - r$ de la distancia inicial.

:::figura[Correlación de 0.3: el grupo con al menos 85 puntos pasa de 89.0 a 77.7, cerca de los 75.7 que predice la recta; con una medición poco confiable, la caída es casi toda la distancia a la media.]{componente="RegressionPlayground"}
```yaml
modo: regresion-a-la-media
nombres:
  x: primer examen (puntos)
  y: segundo examen (puntos)
valores:
  r: 0.3
  corte: 1.5
```
:::
- **Simétrica en el tiempo:** también ocurre al predecir la primera medición a partir de la segunda.
- **No reduce la variación:** la dispersión de la segunda medición puede ser igual a la de la primera; lo que se acerca a la media son los promedios condicionales.
- **Aparece al seleccionar:** solo se ve en grupos elegidos por un valor extremo de una de las mediciones.
- **Desaparece con $|r| = 1$:** sin componente aleatoria, no hay regresión.

## Errores comunes

- **Atribuirla a un tratamiento.** Pacientes reclutados cuando sus síntomas están en el peor punto mejoran en promedio aunque el tratamiento no haga nada; por eso se necesita un grupo de control.

:::figura[Seleccionar los extremos: con correlación 0.5 y corte en 90 puntos, los 7 alumnos elegidos pasan de 91.6 a 83.1 sin que nada haya cambiado en ellos.]{componente="RegressionPlayground"}
```yaml
modo: regresion-a-la-media
nombres:
  x: primer examen (puntos)
  y: segundo examen (puntos)
valores:
  r: 0.5
  corte: 2
```
:::
- **Ver castigos o premios eficaces.** Tras un castigo por un mal desempeño suele venir uno mejor, y tras un elogio uno peor, por pura regresión.
- **Esperar que la población se homogenice.** Generación tras generación la dispersión se mantiene: los extremos se renuevan con otros individuos.
- **Olvidar la selección.** Comparar el antes y el después de un grupo elegido por estar en un extremo siempre muestra movimiento hacia la media.

## Conexiones

Es la lectura de la pendiente estandarizada vista en la [[interpretacion-de-coeficientes]], igual al [[coeficiente-de-correlacion-de-pearson]]. Es una fuente frecuente de conclusiones causales falsas, como advierte [[correlacion-no-implica-causalidad]].

## Formulario

:::formula[Recta en unidades estandarizadas]
$$
\hat{z}_y = r\, z_x
$$

- $z_x = (x - \bar{x})/s_x$: primera medición estandarizada; $\hat{z}_y$: segunda medición predicha, estandarizada; $r$: correlación.
:::

:::formula[Misma media y desviación]
$$
\mathbb{E}[Y \mid X = x] = \mu + r\,(x - \mu)
$$

- $\mu$: media común de las dos mediciones.
:::

:::formula[Acercamiento a la media]
$$
(x - \mu) - (\mathbb{E}[Y \mid X = x] - \mu) = (1 - r)(x - \mu)
$$

- Fracción $1 - r$ de la distancia inicial que se recorre hacia la media.
:::
