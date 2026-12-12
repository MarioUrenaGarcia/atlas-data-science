---
id: correlograma
titulo: Correlograma
titulo_en: Correlogram
alias:
  - gráfica de autocorrelaciones
  - gráfica ACF
modulo: 11
submodulo: '11.1'
orden: 16
nivel: basico
prerrequisitos:
  - funcion-de-autocorrelacion
etiquetas:
  - visualización
  - autocorrelación
  - diagnóstico
  - identificación de modelos
resumen: >
  El correlograma es la gráfica de barras de las autocorrelaciones muestrales contra el rezago, con una banda de
  referencia para ruido blanco. Permite reconocer de un vistazo tendencia, estacionalidad y memoria.
formula: '\pm \frac{1.96}{\sqrt{n}}'
visualizacion:
  componente: TimeSeriesDecomposer
  parametros:
    modo: correlograma
    serie: tendencia
referencias:
  - clave: hyndman-fpp
  - clave: brockwell-davis
publicado: true
---

## Intuición

Las autocorrelaciones de una serie son una lista de números, una por rezago. El **correlograma** los dibuja como barras verticales, una por rezago, con una franja horizontal alrededor de cero que marca lo que el azar produce cuando la serie no tiene memoria. Las barras que salen de la franja señalan dependencia.

Con práctica, el correlograma se lee como una radiografía. Barras que empiezan altas y bajan muy despacio delatan una tendencia o una raíz unitaria. Picos en los rezagos 12, 24 y 36 de una serie mensual delatan estacionalidad anual. Barras que alternan de signo indican oscilaciones rápidas. Y si casi todo queda dentro de la franja, la serie, o el residuo de un modelo, se parece al ruido blanco.

## Definición

:::definicion[Correlograma]
El **correlograma** es la gráfica de las autocorrelaciones muestrales $r_h$ contra el rezago $h = 1, 2, \dots, H$, con una banda horizontal $\pm 1.96/\sqrt{n}$. Si la serie es ruido blanco, cada $r_h$ queda dentro de la banda con probabilidad aproximada 0.95.
:::

:::nota[Qué significa cada símbolo]
- $r_h$: autocorrelación muestral en el rezago $h$.
- $H$: rezago máximo graficado.
- $n$: longitud de la serie; 1.96: cuantil 0.975 de la normal estándar.
:::

## Cómo usar la visualización

El selector elige una serie de 120 datos: ruido blanco, un AR(1) con $\phi = 0.7$, una caminata aleatoria, su diferencia, una tendencia lineal con ruido o una serie estacional mensual. Arriba se dibuja la serie y abajo su correlograma, que se construye barra por barra al reproducir, con la banda $\pm 1.96/\sqrt{n}$; en la serie estacional, las barras de los rezagos 12, 24 y 36 se distinguen. El control de rezago máximo cambia cuántas barras se muestran y las lecturas cuentan las que salen de la banda.

Experimentos sugeridos: comparar el correlograma de la caminata con el de su diferencia; en la serie estacional, localizar los picos en 12 y 24 y el valle en 6.

## Ejemplo

Una serie mensual de 120 observaciones tiene $r_1 = 0.85$, $r_6 = -0.40$, $r_{12} = 0.70$ y $r_{24} = 0.55$.

1. Banda: $1.96/\sqrt{120} = 0.179$.
2. Todos esos valores salen de la banda.
3. El pico en 12 y 24, junto con el valle en 6, indica estacionalidad anual: los meses opuestos del año están en lados contrarios de la media.
4. Un siguiente paso razonable es aplicar una diferencia estacional y volver a mirar el correlograma.

:::figura[Una serie estacional mensual de 120 datos: picos en los rezagos 12 y 24, valles en 6 y 18, y casi todas las barras fuera de la banda de 0.179.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: estacional
rezagos: 30
```
:::

## Propiedades

- **La banda es para ruido blanco.** Para juzgar los rezagos mayores que $q$ en un MA(q), se usa la banda más ancha de Bartlett.
- **Falsas alarmas.** Con $H$ rezagos y banda al 95 %, se esperan unas $0.05\,H$ barras fuera por azar.
- **Rezagos grandes poco confiables.** Con $h$ cerca de $n$ hay pocos pares.

:::figura[Ruido blanco con 40 rezagos: por azar se esperan unas dos barras fuera de la banda, el 5 % de 40; en esta simulación sale una.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: ruido
rezagos: 40
```
:::

## Errores comunes

- **Mirar solo la primera barra.** El patrón completo, no un valor, es lo que informa.
- **Graficar muy pocos rezagos.** En series mensuales conviene ver al menos dos o tres años de rezagos para captar la estacionalidad.
- **Concluir ruido blanco porque ninguna barra sale.** Muchas barras pequeñas del mismo signo pueden ser conjuntamente significativas; se usa la [[prueba-de-ljung-box]].

:::figura[Con solo 5 rezagos, el correlograma de la serie estacional no llega al rezago 12 y la estacionalidad pasa inadvertida.]{componente="TimeSeriesDecomposer"}
```yaml
modo: correlograma
serie: estacional
rezagos: 5
```
:::

## Conexiones

Grafica la [[funcion-de-autocorrelacion]] y suele acompañarse de la [[funcion-de-autocorrelacion-parcial]]. Ayuda a reconocer los [[componentes-de-una-serie]], decidir la [[diferenciacion]] y diagnosticar el [[ruido-blanco]] de los residuos.

## Formulario

:::formula[Banda del correlograma]
$$
\pm \frac{1.96}{\sqrt{n}}
$$

- $n$: longitud de la serie.
:::
