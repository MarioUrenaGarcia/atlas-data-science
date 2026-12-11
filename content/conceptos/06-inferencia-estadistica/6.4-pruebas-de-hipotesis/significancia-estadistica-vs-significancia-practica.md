---
id: significancia-estadistica-vs-significancia-practica
titulo: Significancia estadística vs significancia práctica
titulo_en: Statistical versus practical significance
alias:
  - relevancia práctica
  - significancia clínica
modulo: 6
submodulo: '6.4'
orden: 39
nivel: basico
prerrequisitos:
  - tamano-del-efecto
etiquetas:
  - inferencia
  - interpretación
  - tamaño del efecto
  - decisión
resumen: >
  Un resultado significativo solo indica que el efecto probablemente no es cero; si importa depende de su
  magnitud. Con muestras enormes, efectos triviales resultan significativos.
formula: '\text{significancia: } p < \alpha;\qquad \text{relevancia: } |\hat{d}| \ge d_0\ \text{(idealmente, el intervalo completo)}'
visualizacion:
  componente: HypothesisTestViz
  parametros:
    modo: practica
    d: 0.03
    relevante: 0.2
referencias:
  - clave: kohavi
  - clave: wasserman
publicado: true
---

## Intuición

Una plataforma en línea con millones de visitas prueba dos colores de botón. Con 100 000 usuarios por grupo, una diferencia de 0.02 desviaciones en el tiempo de permanencia da $p < 0.0001$: un resultado "altamente significativo". Pero el efecto es tan pequeño que no justifica ningún cambio. La significancia estadística responde si el efecto es distinto de cero; la **significancia práctica** responde si es lo bastante grande para importar.

El caso inverso es igual de engañoso: un tratamiento con un efecto clínicamente importante puede dar $p = 0.15$ en un estudio pequeño. No es evidencia de que no funcione, sino de que el estudio no tuvo precisión suficiente. El intervalo de confianza del efecto, comparado con el umbral de relevancia, resuelve ambas confusiones.

## Definición

:::definicion[Dos preguntas distintas]
Sea $d$ el efecto y $d_0 > 0$ el menor efecto con importancia práctica, fijado por el contexto.

- **Significancia estadística:** los datos son incompatibles con $d = 0$ al nivel $\alpha$ (el intervalo excluye 0).
- **Relevancia práctica demostrada:** el intervalo de confianza para $d$ está completamente por encima de $d_0$.
- **Irrelevancia demostrada:** el intervalo está dentro de $(-d_0, d_0)$, como en una prueba de equivalencia.
:::

Si el intervalo cruza $d_0$, los datos no permiten decidir sobre la relevancia.

:::nota[Qué significa cada símbolo]
- $d$: tamaño del efecto real; $\hat{d}$: su estimación; $d_0$: umbral de relevancia práctica.
- $p$: valor p; $\alpha$: nivel de significancia.
:::

## Cómo usar la visualización

Se repite el mismo estudio con efecto real 0.03 y muestras cada vez más grandes, de 10 a 200 000 por grupo. A la izquierda el valor p en escala logarítmica; a la derecha el efecto estimado con su intervalo y la línea del efecto mínimo relevante 0.2.

Experimentos sugeridos:

1. Al crecer $n$ el valor p cae por debajo de 0.05 y luego hasta $10^{-10}$, mientras el intervalo se encoge alrededor de 0.03, lejos de 0.2.
2. Subir el efecto real a 0.3: el intervalo termina por encima de 0.2 y el efecto es significativo y relevante.
3. Con efecto 0.3, observar las primeras muestras: un efecto relevante puede no ser significativo con $n$ pequeño.

## Ejemplo

Prueba A/B con 100 000 usuarios por grupo y diferencia estandarizada observada de 0.02.

1. Error estándar: $\sqrt{2/100000} = 0.0045$.
2. $z = 0.02/0.0045 = 4.47$; $p = 7.7 \times 10^{-6}$.
3. Intervalo al 95 %: $0.02 \pm 0.0088 = (0.011,\ 0.029)$.
4. Si el umbral de relevancia es $d_0 = 0.1$, el intervalo entero está por debajo: el efecto existe pero es irrelevante.

:::figura[Efecto real de 0.02 y umbral 0.1: con muestras enormes el valor p es minúsculo y el efecto sigue siendo irrelevante.]{componente="HypothesisTestViz"}
```yaml
modo: practica
d: 0.02
relevante: 0.1
```
:::

## Propiedades

- **El valor p depende de $n$;** el tamaño del efecto no.
- **Cuatro casos:** significativo y relevante, significativo e irrelevante, no significativo con efecto incierto, y no significativo con irrelevancia demostrada.
- **El umbral de relevancia** se fija antes con criterios del dominio (costos, beneficios, mínima diferencia clínicamente importante).
- **Reportar el intervalo** del efecto resuelve la ambigüedad.

:::figura[Efecto de 0.05 con 200 por grupo: la diferencia entre distribuciones es casi imperceptible aunque con muchos datos sería significativa.]{componente="HypothesisTestViz"}
```yaml
modo: efecto
d: 0.05
n: 200
```
:::

## Errores comunes

- **"Altamente significativo" como sinónimo de "muy importante".** Solo refleja precisión.
- **"No significativo" como "sin efecto".** Puede ser falta de datos.
- **Definir el umbral de relevancia después de ver el resultado.**

:::figura[Efecto relevante de 0.4: con muestras pequeñas el valor p supera 0.05, aunque el efecto sea importante.]{componente="HypothesisTestViz"}
```yaml
modo: practica
d: 0.4
relevante: 0.2
```
:::

## Conexiones

Relaciona el [[valor-p]] con el [[tamano-del-efecto]] y el [[intervalo-de-confianza]]. La irrelevancia se demuestra con [[pruebas-de-equivalencia-tost]] y la relevancia se planea con el [[analisis-de-potencia-y-tamano-de-muestra]]. Es una de las [[malinterpretaciones-del-valor-p]] más frecuentes.

## Formulario

:::formula[Estadístico de dos grupos grandes]
$$
z = \frac{\hat{d}}{\sqrt{2/n}}
$$

- $z$: estadístico; $\hat{d}$: diferencia estandarizada estimada; $n$: tamaño por grupo.
:::

:::formula[Intervalo para el efecto]
$$
\hat{d} \pm z_{1-\alpha/2}\sqrt{\frac{2}{n}}
$$

- $\hat{d}$: diferencia estandarizada estimada; $z_{1-\alpha/2}$: cuantil normal que deja $\alpha/2$ en la cola derecha; $n$: tamaño por grupo. Se compara con el umbral de relevancia $d_0$.
:::
